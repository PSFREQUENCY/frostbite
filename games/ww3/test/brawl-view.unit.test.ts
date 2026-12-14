import { Group, PerspectiveCamera, Scene, SkinnedMesh } from "three";
import { describe, expect, it } from "vitest";

import { soundOf } from "../src/app-scene.ts";
import { idOf } from "../src/rules/fighters.ts";
import { createMatch } from "../src/rules/match/create.ts";
import { venue } from "../src/rules/match/props.ts";
import { stepMatch } from "../src/rules/match/tick.ts";
import {
  event,
  matchKind,
  stip,
  type MatchState,
} from "../src/rules/match/types.ts";
import { ringCentres } from "../src/view/arena/layout.ts";
import { createBrawlSet } from "../src/view/brawl-set.ts";
import { commutersOf } from "../src/view/commuters.ts";
import { localsOf } from "../src/view/locals.ts";
import { createStores } from "../src/view/scenes/stores.ts";
import { qualityAt } from "../src/view/quality.ts";
import { createShow } from "../src/view/show.ts";

// A brawl on the screen: the platform or the arcade moved under the fight, the onlookers round it, its things wobbling, leaning and
// toppling as they are crashed into; and the locals waiting to square up in both places.

const fighter = idOf("sia-stables");
const brawl = (where: number): MatchState =>
  createMatch(
    {
      entrants: [
        { cpu: true, fighter, level: 1, team: 0 },
        { cpu: true, fighter: idOf("uni"), level: 1, team: 1 },
      ],
      kind: matchKind.singles,
      stip: where === 0 ? stip.none : stip.brawl,
      venue: where,
    },
    12,
  );
// How many whole people the scene holds (each body has a skeleton).
const bodiesIn = (scene: Scene): number => {
  let found = 0;
  scene.traverse((part) => {
    if (part instanceof SkinnedMesh) found += 1;
  });
  return found;
};

describe("a brawl on the screen", () => {
  it("moves the place under the fight, rings it with onlookers and knocks its things about", () => {
    const scene = new Scene();
    const show = createShow(scene, new PerspectiveCamera(), qualityAt(1));
    const [ringX, ringZ] = ringCentres[0] ?? [0, 0];
    let gathered = 0;
    for (const where of [venue.subway, venue.arcade]) {
      let match = brawl(where);
      for (let tick = 0; tick < 30; tick += 1) {
        match = stepMatch(match);
        const prop = match.props[tick % 3];
        if (prop !== undefined && tick === 10)
          Object.assign(prop, { at: match.tick - 2, hits: 1 });
        if (prop !== undefined && tick === 20) prop.hits = 0;
        show.set({
          blings: [1, 2],
          dances: [0, 1],
          kind: "match",
          match,
          outdoors: true,
        });
        show.land([event.crash * 16 + 1, event.smash * 16], match);
        show.frame(1 / 30, 1 + tick / 30, 0.5);
      }
      gathered = bodiesIn(scene);
      const moved = scene.children
        .flatMap((child) => child.children)
        .some(
          (set) =>
            set.visible &&
            Math.abs(set.position.x - ringX) < 1 &&
            set.position.z < ringZ - 0.2,
        );
      expect(moved).toBe(true);
      expect(show.flash()[0]).toBeGreaterThan(0);
    }
    // Back in the arena: no onlookers, and the places back where they belong.
    show.set({
      blings: [1, 2],
      dances: [0, 1],
      kind: "match",
      match: brawl(0),
    });
    show.frame(1 / 30, 3, 0.5);
    // (The gathering goes home: a dozen fewer people.)
    expect(bodiesIn(scene)).toBeLessThanOrEqual(gathered - 12);
    expect(soundOf(event.crash * 16)).toBe("slam");
    expect(soundOf(event.smash * 16)).toBe("slam");
  });

  it("gathers a dozen of the town's own round a brawl, facing the fight, never either fighter", () => {
    const placed: [string, number, number, number, number][] = [];
    const set = createBrawlSet(
      new Group(),
      { group: new Group(), update: () => undefined },
      createStores([]),
      (key, who, _bling, _act, x, z, _dt, _turn, yaw) =>
        placed.push([key, who, x, z, yaw]),
    );
    const match = brawl(venue.subway);
    expect(set.people(brawl(0))).toEqual([]);
    const people = set.people(match);
    expect(people).toHaveLength(12);
    const fighting = match.wrestlers.map(({ fighter: who }) => who);
    for (const [, who] of people) expect(fighting).not.toContain(who);
    expect(set.frame(match, 1, 0.9, 1 / 30)).toBe(true);
    expect(placed).toHaveLength(12);
    const [ringX, ringZ] = ringCentres[0] ?? [0, 0];
    for (const [, , x, z, yaw] of placed) {
      expect(Math.hypot(x - ringX, z - ringZ)).toBeGreaterThan(3.3);
      // Facing the middle: a step along the way they face brings them nearer.
      const nearer = Math.hypot(
        x + Math.sin(yaw) - ringX,
        z + Math.cos(yaw) - ringZ,
      );
      expect(nearer).toBeLessThan(Math.hypot(x - ringX, z - ringZ));
    }
    expect(set.frame(null, 1, 0, 1 / 30)).toBe(false);
  });

  it("has a local waiting to square up on the platform and in the arcade, and nobody where there is none", () => {
    const show = createShow(new Scene(), new PerspectiveCamera(), qualityAt(1));
    const challenger = idOf("uni");
    const walker = { look: 0, moving: false, x: -6, yaw: 0, z: 1.2 };
    const under = {
      bling: 1,
      challenger,
      fighter,
      kind: "under",
      walker,
    } as const;
    // On the platform: the challenger and the commuters; on a ride, a carriage of commuters and no challenger.
    expect(localsOf(under)[0]?.[1]).toBe(challenger);
    const waiting = commutersOf(under);
    expect(waiting.length).toBeGreaterThan(3);
    expect(localsOf({ ...under, challenger: undefined })).toEqual(waiting);
    const riding = commutersOf({ ...under, ride: 0.5 });
    expect(localsOf({ ...under, ride: 0.5 })).toEqual(riding);
    expect(riding[0]?.[0]).not.toBe(waiting[0]?.[0]);
    expect(commutersOf({ bling: 1, fighter, kind: "home", tier: 1 })).toEqual(
      [],
    );
    const store = {
      bling: 1,
      challenger,
      fighter,
      kind: "store",
      store: 1,
      walker,
    } as const;
    expect(localsOf(store)).toHaveLength(3);
    for (const [at, scene] of [
      under,
      store,
      { ...under, walker: { ...walker, x: 9 } },
      { ...under, ride: 0.2 },
    ].entries()) {
      show.set(scene);
      show.frame(1 / 30, at, 0);
    }
  });
});
