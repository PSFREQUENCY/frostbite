import { CylinderGeometry, Group, Mesh } from "three";

import { propHits, propKind, venue } from "../rules/match/props.ts";
import type { MatchState, Prop } from "../rules/match/types.ts";
import { roster } from "../roster/index.ts";
import type { Act } from "./body/animate.ts";
import { deck, ringCentres } from "./arena/layout.ts";
import type { Scene3 } from "./scene3.ts";
import { roofTop } from "./scenes/penthouse.ts";
import type { Town } from "./scenes/town.ts";
import { clay, glow, metal } from "./clay.ts";
import { box, brawlStand } from "./scenes/stock.ts";
import type { Stores } from "./scenes/stores.ts";
import { arcadeStore } from "../world/street.ts";

// A brawl's set: the Undercity's platform or the Mempool Arcade moved under the fight (so the spot in it where the fight is sits on the
// main ring's floor), the place's things in the way (which wobble when someone crashes into them, lean as they take damage and topple
// when broken), and a gathering of people round the floor (whole bodies, from the town's own), egging the fight on, on their toes as it
// gets loud and roaring when someone goes into the scenery.

export interface BrawlSet {
  // The people gathered round a brawl, each a key and who they are (none away from one).
  people(match: MatchState): readonly (readonly [string, number])[];
  // Shows the brawl in `match`, or puts the places back where they belong (and says whether a brawl is on).
  frame(
    match: MatchState | null,
    time: number,
    heat: number,
    dt: number,
  ): boolean;
}

// Puts one person in the scene: key, who, bling, act, where, the frame's time step, a spin on top, and which way they face.
export type Place = (
  key: string,
  fighter: number,
  bling: number,
  act: Act,
  x: number,
  z: number,
  dt: number,
  turn: number,
  yaw: number,
) => void;

// Where the town sits: under a spar at the Sparring Grounds (its rings on the arena's), under a private match on the roof over the
// penthouse (its roof deck on the main ring's floor), and where it belongs for every scene out in it.
export function placeTown(
  town: Pick<Town, "group" | "update">,
  now: Scene3,
  outdoors: boolean,
  [sparX, sparZ]: readonly [number, number],
  time: number,
): void {
  const roof = now.kind === "match" && now.match.venue === venue.roof;
  const kind = now.kind;
  town.group.visible =
    kind === "town" ||
    kind === "climb" ||
    kind === "bowl" ||
    kind === "lift" ||
    outdoors ||
    roof;
  const [ringX, ringZ] = ringCentres[0] ?? [0, 0];
  if (roof) town.group.position.set(ringX, -roofTop, ringZ);
  else if (outdoors) town.group.position.set(-sparX, -deck, -sparZ);
  else town.group.position.set(0, 0, 0);
  if (roof || outdoors) town.update(time);
}

// Where in each place the fight is: the platform in front of the train, the arcade's floor before its front row (the roof is placed
// with the town).
const spots: readonly (readonly [number, number])[] = [
  [0, 0],
  [0, 0.6],
  [-0.6, 1.4],
  [0, 0],
];
const gathered = 12;
const shirts = ["#e0464a", "#f2c74a", "#3fb4e8", "#7a5af5", "#39c46a"];
const moods = ["cheer", "shout", "point", "flex"] as const;

// Who gathers: the town's own, picked by the place and their spot, never either of the two fighting.
function gatheringOf(
  match: MatchState,
): readonly (readonly [string, number])[] {
  const fighting = new Set(match.wrestlers.map(({ fighter }) => fighter));
  const pool = roster
    .map((_, index) => index)
    .filter((index) => !fighting.has(index));
  return Array.from({ length: gathered }, (_, at) => {
    const who = pool[(at * 7 + match.venue * 13) % pool.length] ?? 0;
    return [`crowd:brawl:${String(at)}:${String(who)}`, who] as const;
  });
}

function thingFor(kind: number, hx: number, hz: number, at: number): Group {
  const made = new Group();
  const w = (hx * 2) / 1_000;
  const d = (hz * 2) / 1_000;
  const bright = shirts[at % shirts.length] ?? "#7a5af5";
  if (kind === propKind.bench)
    made.add(
      box(w, 0.1, d, clay("#8a5a3a", { prints: 0.08 }), 0, 0.45, 0),
      box(w, 0.5, 0.08, clay("#8a5a3a"), 0, 0.75, -d / 2),
      box(0.08, 0.42, d * 0.8, metal("#5a5f6a"), -w / 2 + 0.15, 0.2, 0),
      box(0.08, 0.42, d * 0.8, metal("#5a5f6a"), w / 2 - 0.15, 0.2, 0),
    );
  else if (kind === propKind.bin) {
    const can = new Mesh(
      new CylinderGeometry(w / 2, w / 2.4, 0.9, 14),
      metal("#7a8290"),
    );
    can.position.y = 0.45;
    can.castShadow = true;
    made.add(can, box(w, 0.06, d, metal("#3a3f4a"), 0, 0.92, 0));
  } else if (kind === propKind.ticket)
    made.add(
      box(w, 1.5, d, clay("#2a3a5a", { prints: 0.05 }), 0, 0.75, 0),
      box(w * 0.8, 0.4, 0.02, glow("#7ff0e0", 1.2), 0, 1.15, d / 2 + 0.01),
    );
  else if (kind === propKind.cabinet)
    made.add(
      box(w, 1.9, d, clay(bright, { prints: 0.03 }), 0, 0.95, 0),
      box(w * 0.8, 0.6, 0.02, glow("#bfefff", 0.45), 0, 1.45, d / 2 + 0.01),
      box(w * 0.7, 0.08, 0.3, clay("#1a1a2a"), 0, 1.0, d / 2 + 0.1),
    );
  else if (kind === propKind.air)
    made.add(
      box(w, 1.1, d, metal("#8a9098"), 0, 0.55, 0),
      box(w * 0.8, 0.05, d * 0.8, metal("#3a3f4a"), 0, 1.12, 0),
      box(w * 0.5, 0.5, 0.02, clay("#2a2f3a"), 0, 0.6, d / 2 + 0.01),
    );
  else if (kind === propKind.vent) {
    const pipe = new Mesh(
      new CylinderGeometry(w / 2.4, w / 2, 1.3, 12),
      metal("#b0b6be"),
    );
    pipe.position.y = 0.65;
    pipe.castShadow = true;
    made.add(pipe, box(w, 0.12, d, metal("#7a8290"), 0, 1.36, 0));
  } else if (kind === propKind.skylight)
    made.add(
      box(w, 0.35, d, metal("#5a5f6a"), 0, 0.17, 0),
      box(w * 0.9, 0.04, d * 0.85, glow("#9fdcff", 0.6), 0, 0.37, 0),
    );
  else
    made.add(
      box(w, 0.75, d, glow("#9fdcff", 0.25), 0, 0.38, 0),
      box(w * 0.4, 0.22, d * 0.4, clay("#ff7ab0"), -w * 0.2, 0.86, 0),
      box(w * 0.4, 0.22, d * 0.4, clay("#f2c74a"), w * 0.2, 0.86, 0.05),
    );
  return made;
}

export function createBrawlSet(
  world: Group,
  station: { readonly group: Group; update(time: number): void },
  stores: Stores,
  place: Place,
): BrawlSet {
  const under = station.group;
  const group = new Group();
  world.add(group);
  const things: Group[] = [];
  let built: readonly Prop[] | null = null;
  let builtFor = -1;
  const [ringX, ringZ] = ringCentres[0] ?? [0, 0];
  const hideStands = (hide: boolean): void =>
    stores.group.traverse((part) => {
      if (part.name === brawlStand) part.visible = !hide;
    });
  const build = (match: MatchState): void => {
    for (const thing of things) group.remove(thing);
    things.length = 0;
    match.props.forEach((prop, at) => {
      const thing = thingFor(prop.kind, prop.hx, prop.hz, at);
      things.push(thing);
      group.add(thing);
    });
    built = match.props;
    builtFor = match.venue;
  };
  return {
    // (A private match on the roof has nobody gathered round.)
    people: (match) =>
      match.venue === venue.ring || match.venue === venue.roof
        ? []
        : gatheringOf(match),
    frame(match, time, heat, dt) {
      const where = match?.venue ?? venue.ring;
      group.visible = where !== venue.ring;
      const [sx, sz] = spots[where] ?? [0, 0];
      under.position.set(
        where === venue.subway ? ringX - sx : 0,
        0,
        where === venue.subway ? ringZ - sz : 0,
      );
      stores.group.position.set(
        where === venue.arcade ? ringX - sx : 0,
        0,
        where === venue.arcade ? ringZ - sz : 0,
      );
      hideStands(where === venue.arcade);
      if (match === null || where === venue.ring) return false;
      if (where === venue.subway) {
        under.visible = true;
        station.update(time);
      } else if (where === venue.arcade) {
        stores.set(arcadeStore);
        stores.group.visible = true;
      }
      if (built === null || builtFor !== where || match.tick === 0)
        build(match);
      match.props.forEach((prop, at) => {
        const thing = things[at];
        if (thing === undefined) return;
        const since = match.tick - prop.at;
        const wobble = since < 12 ? Math.sin(since * 1.3) * 0.12 : 0;
        const lean = ((propHits - prop.hits) / propHits) * 0.22;
        thing.position.set(
          prop.x / 1_000,
          prop.hits > 0 ? 0 : -0.1,
          prop.z / 1_000,
        );
        thing.rotation.set(
          prop.hits > 0 ? wobble : -Math.PI / 2.3,
          0,
          prop.hits > 0 ? lean * (at % 2 === 0 ? 1 : -1) : 0.3,
        );
      });
      // The gathering in a ring round the floor, two deep, a gap in front for the camera. Just after a crash, everyone roars.
      const since = Math.min(
        ...match.props.map((prop) => match.tick - prop.at),
      );
      const roar = since < 45 ? 1 - since / 45 : 0;
      (where === venue.roof ? [] : gatheringOf(match)).forEach(
        ([key, who], at) => {
          const angle = Math.PI * 0.64 + (at / (gathered - 1)) * Math.PI * 1.72;
          const circle = at % 2 === 0 ? 3.4 : 3.95;
          const x = ringX + Math.cos(angle) * circle;
          const z = ringZ + Math.sin(angle) * circle;
          const beat = Math.sin(time * (2.4 + heat * 3) + at * 1.9);
          const loud = Math.min(1, heat * 0.8 + roar);
          place(
            key,
            who,
            0,
            {
              face: loud > 0.6 ? "yell" : "proud",
              lift: Math.max(0, beat) * (0.02 + loud * 0.12),
              mix: Math.min(1, loud * 0.7 + (beat + 1) * 0.15 + roar * 0.4),
              next:
                moods[(at + Math.floor(time / 3)) % moods.length] ?? "cheer",
              pose: "stand",
            },
            x,
            z,
            dt,
            0,
            Math.atan2(ringX - x, ringZ - z),
          );
        },
      );
      return true;
    },
  };
}
