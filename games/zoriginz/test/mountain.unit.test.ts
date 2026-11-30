import { describe, expect, it } from "vitest";

import { peaks } from "../src/rules/chunks.ts";
import {
  alignment,
  natureOf,
  resonance,
  verdictOf,
} from "../src/rules/communion.ts";
import { worldLimit } from "../src/rules/constants.ts";
import { lackFor, needFor } from "../src/rules/expedition.ts";
import type { World } from "../src/rules/types.ts";
import {
  away,
  begin,
  deed,
  go,
  reasonOf,
  shaped,
  testSeed,
} from "./support/worlds.ts";

const foot = peaks(testSeed)[0] ?? { x: 0, y: 0 };
// At the foot of Obsidian Echoes with a pack for any band: skills, food, warmth, a rope, pitons and a lantern.
function atFoot(change: (copy: World) => void = () => undefined): World {
  return shaped(begin(), (copy) => {
    Object.assign(copy, { x: foot.x, y: foot.y });
    Object.assign(copy.wanderer, {
      composure: 100,
      endurance: 100,
      lanterns: 1,
      navigation: 100,
      pitons: 2,
      provisions: 60,
      rope: 1,
      warmth: 20,
    });
    change(copy);
  });
}
const up = (world: World, bands: number): World => {
  let at = world;
  for (let band = 0; band < bands; band += 1) at = go(at, "climb", { dir: 1 });
  return at;
};

describe("climbing an Archon Peak", () => {
  it("goes a band at a time and back down, and nothing else is done on the mountain", () => {
    expect(reasonOf(atFoot(), "climb", { dir: -1 })).toBe(
      "you are at the foot already",
    );
    const high = up(atFoot(), 2);
    expect(high.climb).toEqual({ band: 2, peak: 0 });
    expect(high.counters.highestBand).toBe(2);
    expect(reasonOf(high, "wait", { span: "season" })).toBe(
      "the mountain is no place to wait",
    );
    expect(reasonOf(high, "travel", { dir: 0 })).toBe(
      "climb down to the foot of the mountain first",
    );
    expect(reasonOf(high, "act", deed("observe", -7))).toBe(
      "there is no one up here",
    );
    const down = go(go(high, "climb", { dir: -1 }), "climb", { dir: -1 });
    expect(down.climb).toEqual({ band: 0, peak: -1 });
  });

  it("drives back a wanderer short of a rope, freezing their best gear where they turned, for a later climb to find", () => {
    const short = up(
      atFoot((copy) => void (copy.wanderer.rope = 0)),
      2,
    );
    const turned = go(short, "climb", { dir: 1 });
    expect(turned.climb).toEqual({ band: 0, peak: -1 });
    expect(turned.relics).toMatchObject([
      { band: 3, item: "lantern", peak: 0 },
    ]);
    expect(turned.wanderer.lanterns).toBe(0);
    expect(turned.ledger.some((entry) => entry.kind === "climb-fail")).toBe(
      true,
    );
    const roped = shaped(turned, (copy) => void (copy.wanderer.rope = 1));
    const found = up(roped, 3);
    expect(found.relics).toEqual([]);
    expect(found.wanderer.lanterns).toBe(1);
    expect(found.counters.relics).toBe(1);
  });

  it("leaves the best of what it carries when driven back: a lantern, then pitons, rope, warmth or food", () => {
    const packs: [Partial<World["wanderer"]>, string | undefined][] = [
      [{ lanterns: 0, pitons: 1 }, "pitons"],
      [{ lanterns: 0, pitons: 0, rope: 1 }, "rope"],
      [{ lanterns: 0, pitons: 0, rope: 0, warmth: 5 }, "warmth"],
      [
        { lanterns: 0, pitons: 0, rope: 0, warmth: 0, provisions: 3 },
        "provisions",
      ],
    ];
    for (const [pack, item] of packs) {
      const high = atFoot((copy) => {
        Object.assign(copy.wanderer, pack, { composure: 0 });
        copy.climb = { band: 3, peak: 0 };
      });
      expect(go(high, "climb", { dir: 1 }).relics.at(-1)?.item).toBe(item);
    }
  });

  it("reaches the summit, where the Archon wakes and waits for answers, and there is nowhere higher", () => {
    const summit = up(atFoot(), 6);
    expect(summit.counters.summits).toBe(1);
    expect(summit.communion).toMatchObject({ answers: [], archon: 0 });
    for (const [type, data] of [
      ["wait", { span: "season" }],
      ["travel", { dir: 0 }],
      ["act", deed("observe", -7)],
      ["climb", { dir: -1 }],
      ["dig", {}],
    ] as const)
      expect(reasonOf(summit, type, data)).toBe(
        "the Archon is speaking: answer it",
      );
    const quiet = shaped(summit, (copy) => void (copy.communion = null));
    expect(reasonOf(quiet, "climb", { dir: 1 })).toBe(
      "there is nowhere higher to climb",
    );
  });

  it("loses a wanderer without composure in a storm high up, and their heir takes the road", () => {
    let lost: World | null = null;
    // Dice states spread over the whole range (a storm is a roll of 80 or more in a hundred).
    for (let step = 1; step < 400 && lost === null; step += 1) {
      const rng = Math.imul(step, 2_654_435_761) >>> 0;
      const set = atFoot((copy) => {
        copy.climb = { band: 4, peak: 0 };
        copy.wanderer.composure = 0;
        copy.rng = rng;
      });
      const after = go(set, "climb", { dir: 1 });
      if (after.ledger.some((entry) => entry.kind === "lost")) lost = after;
    }
    expect(lost?.wanderer.generation).toBe(2);
  });

  it("asks for food, warmth, rope, pitons, a lantern and skill, band by band", () => {
    expect(needFor(1)).toMatchObject({ provisions: 1, rope: false, warmth: 0 });
    expect(needFor(6)).toMatchObject({ lantern: true, others: 30, skill: 60 });
    const bare = begin();
    expect(lackFor(bare, 0, 1, true)).toBe(null);
    expect(
      lackFor(
        shaped(bare, (c) => void (c.wanderer.provisions = 0)),
        0,
        1,
        false,
      ),
    ).toBe("provisions");
    expect(lackFor(bare, 0, 5, false)).toBe("warmth");
    const warm = shaped(bare, (copy) => void (copy.wanderer.warmth = 9));
    expect(lackFor(warm, 0, 3, false)).toBe("rope");
    const roped = shaped(warm, (copy) => void (copy.wanderer.rope = 1));
    expect(lackFor(roped, 0, 4, false)).toBe("pitons");
    const pinned = shaped(roped, (copy) => void (copy.wanderer.pitons = 2));
    expect(lackFor(pinned, 0, 5, false)).toBe("lantern");
    const lit = shaped(pinned, (copy) => void (copy.wanderer.lanterns = 1));
    expect(lackFor(lit, 0, 4, false)).toBe("composure");
    const calm = shaped(lit, (copy) => void (copy.wanderer.composure = 90));
    expect(lackFor(calm, 0, 5, false)).toBe("skill");
  });
});

describe("Archon Communion", () => {
  const summit = up(atFoot(), 6);
  const answer = (world: World, answers: readonly number[]): World =>
    answers.reduce((at, one) => go(at, "commune", { answer: one }), world);
  const holding = (count: number) =>
    shaped(summit, (copy) => {
      for (let one = 0; one < count; one += 1)
        copy.wanderer.heirlooms.push({ from: one, id: one });
    });

  it("sets the greater age for three heirlooms given up", () => {
    const after = answer(holding(3), [3, 3, 3]);
    expect(after.communion).toBeNull();
    expect(after.directives).toEqual([1, 0, 0]);
    expect(after.counters.ages).toBe(1);
    expect(after.ledger.at(-1)).toMatchObject({
      kind: "age",
      what: "Age of Oaths",
    });
  });

  it("sets the lesser age for answers that lean its way, and keeps silent for the stance it fears", () => {
    expect(answer(holding(2), [3, 3, 0]).directives[0]).toBe(2);
    const silent = answer(summit, [1, 1, 1]);
    expect(silent.directives).toEqual([0, 0, 0]);
    expect(silent.ledger.at(-1)?.kind).toBe("silence");
  });

  it("refuses an heirloom the wanderer does not carry", () => {
    expect(reasonOf(summit, "commune", { answer: 3 })).toBe(
      "you carry nothing precious enough to offer",
    );
  });

  it("weighs the life lived and the answers given", () => {
    expect(natureOf("sabotage")).toBe(1);
    expect(natureOf("teach")).toBe(0);
    expect(natureOf("arrive")).toBe(2);
    const lived = shaped(begin(), (copy) => {
      Object.assign(copy.counters, {
        kindness: 2,
        mended: 1,
        protects: 3,
        sabotages: 2,
      });
    });
    expect([0, 1, 2].map((archon) => alignment(lived, archon))).toEqual([
      9, 8, 11,
    ]);
    expect(resonance(lived, 2, [-1, -1, -1], [2, 2, 2])).toBe(41);
    expect(verdictOf(lived, 2, [-1, -1, -1], [2, 3, 2])).toBe(2);
    expect(verdictOf(lived, 2, [-1, -1, -1], [0, 0, 0])).toBe(0);
  });
});

describe("the edges of the walk", () => {
  it("stop at the end of the world, and waiting away from a village eats the pack", () => {
    const edge = shaped(begin(), (copy) => void (copy.x = worldLimit));
    expect(reasonOf(edge, "travel", { dir: 2 })).toBe(
      "the world ends here, for now",
    );
    const out = away(begin());
    const waited = go(out, "wait", { span: "year" });
    expect(waited.wanderer.provisions).toBe(
      Math.max(0, out.wanderer.provisions - 4),
    );
  });
});
