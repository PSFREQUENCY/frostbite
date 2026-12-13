import { PerspectiveCamera, Vector2, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { nearestPeak } from "../src/agents/intent.ts";
import { freshUi, onKey, onTap } from "../src/page/director.ts";
import { halts, journeyTo, toPeak } from "../src/page/journey.ts";
import { localVoice } from "../src/agents/voice.ts";
import { journeyLine, narrate } from "../src/page/narrator.ts";
import { perform } from "../src/page/perform.ts";
import { peakAt, peaks, reach } from "../src/rules/chunks.ts";
import { zoriginzRules } from "../src/rules/index.ts";
import { here } from "../src/rules/settlements.ts";
import type { Entry, World } from "../src/rules/types.ts";
import { hitAt } from "../src/screen/hit.ts";
import { horizonY, sceneOf } from "../src/screen/scene.ts";
import { createRunSession } from "../src/session.ts";
import { pick } from "../src/view/pick.ts";
import { begin, shaped, testSeed } from "./support/worlds.ts";

// The road to the mountains: one choice that walks a stretch at a time to a peak's foot, every stretch a travel the rules record.
const fresh = () => createRunSession({ seed: testSeed });

describe("a journey to a peak", () => {
  it("walks to the foot of the nearest peak, or stops where something needs the player, and replays stretch by stretch", () => {
    const session = fresh();
    const peak = nearestPeak(session.state());
    const before = session.state();
    expect(journeyTo(session, peak)).toEqual({ ok: true });
    const after = session.state();
    const base = peaks(testSeed)[peak] ?? { x: 0, y: 0 };
    const left = reach(base, after);
    expect(left === 0 || halts(after, left)).toBe(true);
    expect(after.week).toBeGreaterThan(before.week);
    expect(session.news().length).toBeGreaterThan(0);
    // Each stretch is in the record as its own travel, and the rules replay them to the same place.
    const record = session.record();
    const travels = record.inputs.filter((input) => input.type === "travel");
    expect(travels.length).toBeGreaterThanOrEqual(reach(base, before) - left);
    let replayed = zoriginzRules.init(testSeed, {});
    for (const input of record.inputs) {
      if (!replayed.ok) break;
      replayed = zoriginzRules.step(replayed.state, input);
    }
    expect(replayed.ok && [replayed.state.x, replayed.state.y]).toEqual([
      after.x,
      after.y,
    ]);
  });

  it("goes on from where it stopped until it stands at the foot, then says how to climb", () => {
    const session = fresh();
    const peak = 1;
    for (
      let leg = 0;
      leg < 12 && peakAt(testSeed, ...at(session)) !== peak;
      leg += 1
    ) {
      const outcome = perform(session, { kind: "journey", peak });
      if (!outcome.ok) break;
      // A gate held by bandits is answered by walking away from it.
      if (session.state().standoff >= 0)
        perform(session, { dir: 4, kind: "travel" });
    }
    expect(peakAt(testSeed, ...at(session))).toBe(peak);
    const there = perform(session, { kind: "journey", peak });
    expect(there.ok).toBe(false);
    expect(there.ok ? "" : there.reason).toContain("already: climb with R");
    expect(perform(session, { dir: 1, kind: "climb" }).ok).toBe(true);
    expect(
      perform(session, { kind: "journey", peak }).ok ? "" : "refused",
    ).toBe("refused");
  });

  it("stops for a standoff, the Archon, the end, and a village short of food, but never in open country", () => {
    const world = begin();
    const village = here(world) !== undefined;
    expect(village).toBe(true);
    const hungry = shaped(world, (copy) => {
      copy.wanderer.provisions = 1;
    });
    expect(halts(hungry, 9)).toBe(true);
    expect(halts(hungry, 1)).toBe(false);
    expect(halts(world, 20)).toBe(false);
    expect(
      halts(
        shaped(world, (copy) => void (copy.standoff = 3)),
        9,
      ),
    ).toBe(true);
    expect(
      halts(
        shaped(world, (copy) => void (copy.ended = true)),
        9,
      ),
    ).toBe(true);
    const listening = shaped(world, (copy) => {
      copy.communion = { answers: [], archon: 0, asked: [-1, -1, -1] };
    });
    expect(halts(listening, 9)).toBe(true);
    const road = shaped(hungry, (copy) =>
      Object.assign(copy, { x: 40, y: 40 }),
    );
    expect(here(road)).toBeUndefined();
    expect(halts(road, 9)).toBe(false);
  });

  it("is a guarded way: no further than its longest, nothing at the foot or for a peak that is not there", () => {
    const world = begin();
    const next = toPeak(0);
    let steps = 0;
    while (next(world) !== null) steps += 1;
    expect(steps).toBe(64);
    const base = peaks(testSeed)[0] ?? { x: 0, y: 0 };
    expect(
      toPeak(0)(shaped(world, (copy) => Object.assign(copy, base))),
    ).toBeNull();
    expect(toPeak(7)(world)).toBeNull();
  });

  it("is refused at its first stretch as the rules refuse it, and a walk that stops at once is no journey", () => {
    const session = fresh();
    expect(session.journey(() => 9)).toEqual({
      ok: false,
      reason: "the direction is a whole number from 0 to 7",
    });
    expect(session.journey(() => null)).toEqual({
      ok: false,
      reason: "there is no way to walk",
    });
    const ways = [2, 2, 9];
    expect(session.journey(() => ways.shift() ?? null)).toEqual({ ok: true });
    expect(session.state().x).toBe(2);
  });
});

describe("the words after a journey", () => {
  it("count the weeks on the road and say where it ended", () => {
    const world = begin();
    const base = peaks(testSeed)[0] ?? { x: 0, y: 0 };
    const atFoot = shaped(world, (copy) => {
      Object.assign(copy, base);
      copy.week += 1;
    });
    expect(journeyLine(world, atFoot)).toMatch(
      /^A week on the road\. The foot of the Peak of Obsidian Echoes, .*Climb with R, or type climb\.$/u,
    );
    const short = shaped(world, (copy) => {
      copy.week += 9;
      copy.wanderer.provisions = 2;
    });
    expect(journeyLine(world, short)).toMatch(
      /^9 weeks on the road\. .* Buy provisions here before going on\.$/u,
    );
  });
});

describe("a climb driven back", () => {
  const turned = async (gear: Partial<World["wanderer"]>, band = 1) => {
    const base = peaks(testSeed)[0] ?? { x: 0, y: 0 };
    const before = shaped(begin(), (copy) => {
      Object.assign(copy, base);
      Object.assign(copy.wanderer, gear);
      if (band > 1) copy.climb = { band: band - 1, peak: 0 };
    });
    const lines: string[] = [];
    const overlay = {
      clear: () => undefined,
      era: () => undefined,
      narrate: (text: string) => void lines.push(text),
      say: () => undefined,
    };
    const failed: Entry = {
      cause: -1,
      id: 900,
      kind: "climb-fail",
      place: "",
      size: band,
      week: 0,
      what: "Obsidian Echoes",
      who: "Una",
    };
    await narrate(
      localVoice,
      overlay,
      { dir: 1, kind: "climb" },
      before,
      before,
      [failed],
    );
    return lines.join(" ");
  };

  it("says what the wanderer went up without, or that a storm turned them back", async () => {
    expect(await turned({ provisions: 0 })).toBe(
      "Una was driven back on Obsidian Echoes, at band 1. They had too few provisions.",
    );
    expect(await turned({ provisions: 9, warmth: 9 })).toMatch(
      /A storm turned them back\.$/u,
    );
    expect(await turned({ provisions: 9, rope: 0, warmth: 9 }, 3)).toMatch(
      /They had no rope\.$/u,
    );
    const geared = {
      lanterns: 1,
      pitons: 2,
      provisions: 9,
      rope: 1,
      warmth: 9,
    };
    expect(await turned({ ...geared, composure: 0 }, 4)).toMatch(
      /Their composure was not yet equal to it\.$/u,
    );
  });
});

describe("setting out", () => {
  it("is M for the nearest peak, or a tap on a peak on the horizon, flat or in three dimensions", () => {
    const world = begin();
    expect(
      onKey(world, sceneOf(world, null), freshUi, "mountain"),
    ).toMatchObject({
      choice: { kind: "journey", peak: nearestPeak(world) },
      kind: "choice",
    });
    const model = sceneOf(world, null);
    expect(
      onTap(world, model, freshUi, { x: 0, y: 0 }, { kind: "peak", peak: 2 }),
    ).toMatchObject({
      choice: { kind: "journey", peak: 2 },
    });
    const mark = model.peaks[0];
    if (mark === undefined) throw new Error("no peak on the horizon");
    expect(hitAt(model, mark.x, horizonY - mark.height / 3)).toEqual({
      kind: "peak",
      peak: mark.peak,
    });
    const camera = new PerspectiveCamera(50, 16 / 9, 0.1, 5000);
    camera.position.set(0, 1.6, 0);
    camera.lookAt(0, 200, -1500);
    camera.updateMatrixWorld(true);
    const spire = {
      height: 820,
      peak: 1,
      position: new Vector3(0, 0, -1500),
      radius: 170,
    };
    expect(
      pick(camera, new Vector2(0, 0), [], [], () => 0, [spire]).hit,
    ).toEqual({
      kind: "peak",
      peak: 1,
    });
    expect(
      pick(camera, new Vector2(0.95, 0.9), [], [], () => 0, [spire]).hit,
    ).toEqual({
      kind: "sky",
    });
  });
});

function at(session: ReturnType<typeof fresh>): [number, number] {
  const world: World = session.state();
  return [world.x, world.y];
}
