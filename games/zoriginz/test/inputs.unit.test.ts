import type { JsonValue } from "@frostbite/game-sdk/protocol";
import { describe, expect, it } from "vitest";

import { maxMoves } from "../src/rules/constants.ts";
import { zoriginzRules as rules } from "../src/rules/index.ts";
import { here } from "../src/rules/settlements.ts";
import { play } from "./support/bots.ts";
import {
  away,
  begin,
  deed,
  go,
  reasonOf,
  shaped,
  stepOf,
  testSeed,
} from "./support/worlds.ts";

// The first village of the test seed is Wynbrook: Varo the elder (0), Lune the miller (1), Wren the baker (2), Ansel, a child of twelve
// (3), Lio the smith (4) and Dara the guard (5).
const ansel = 3;
const wren = 2;
type Case = readonly [string, Record<string, JsonValue>, string];

describe("what the rules take as a choice", () => {
  it("starts a chronicle only with no settings", () => {
    expect(rules.init(testSeed, { hard: true })).toEqual({
      ok: false,
      reason: "no such setting: hard",
    });
    expect(rules.init(testSeed, {}).ok).toBe(true);
    expect(here(begin())?.name).toBe("Wynbrook");
  });

  const refused: readonly Case[] = [
    ["jump", {}, "no such input: jump"],
    ["act", { verb: "offer" }, "the input takes exactly: good, target, verb"],
    ["act", deed("dance", -7), "no such deed"],
    [
      "act",
      deed("observe", 1.5),
      "the target must be a whole number from -7 up",
    ],
    [
      "act",
      deed("observe", -8),
      "the target must be a whole number from -7 up",
    ],
    ["act", { good: 3, target: -7, verb: "trade" }, "no such good"],
    ["act", deed("trade", wren, "gold"), "no such good"],
    ["act", deed("offer", wren, "rope"), "only a trade names a good"],
    ["act", deed("offer", 9_999), "there is no such person here"],
    [
      "act",
      deed("sabotage", wren),
      "sabotage is done to a building, not a person",
    ],
    ["act", deed("trade", wren), "say what to trade for"],
    ["act", deed("threaten", ansel), "Ansel is only a child"],
    ["act", deed("steal", -7), "you cannot steal a whole settlement"],
    ["act", deed("teach", -1), "you cannot teach a building"],
    ["wait", { span: "week" }, "the span is season, year or decade"],
    ["wait", {}, "the input takes exactly: span"],
    ["travel", { dir: 8 }, "the direction is a whole number from 0 to 7"],
    ["travel", { dir: -1 }, "the direction is a whole number from 0 to 7"],
    ["climb", { dir: 0 }, "climb up with 1 or down with -1"],
    ["climb", { dir: 1 }, "there is no mountain here to climb"],
    ["climb", { dir: -1 }, "there is no mountain here to climb"],
    ["commune", { answer: 4 }, "the answer is a whole number from 0 to 3"],
    ["commune", { answer: 0 }, "no Archon is listening"],
    ["dig", { deep: 1 }, "the input takes no fields"],
    ["end", { now: 1 }, "the input takes no fields"],
  ];

  it("refuses each choice it cannot judge, saying why, and changes nothing for it", () => {
    const world = begin();
    for (const [type, data, reason] of refused) {
      expect(reasonOf(world, type, data), type).toBe(reason);
    }
    expect(world.moves).toBe(0);
    expect(world).toEqual(begin());
  });

  it("refuses a deed where there is nobody, and a sale nobody makes", () => {
    const out = away(begin());
    expect(reasonOf(out, "act", deed("observe", -7))).toBe(
      "there is no one here to deal with",
    );
    expect(reasonOf(begin(), "act", deed("trade", 0, "rope"))).toBe(
      "Varo has no rope to sell",
    );
    const broke = shaped(begin(), (copy) => void (copy.wanderer.coin = 0));
    expect(reasonOf(broke, "act", deed("trade", wren, "provisions"))).toBe(
      "you have too little coin",
    );
  });

  it("counts every accepted choice as a move, and a deed but not a look as a deed", () => {
    const world = begin();
    const looked = go(world, "act", deed("observe", wren));
    expect(looked.moves).toBe(1);
    expect(looked.counters.deeds).toBe(0);
    const protectedPlace = go(looked, "act", deed("protect", -7));
    expect(protectedPlace.moves).toBe(2);
    expect(protectedPlace.counters.deeds).toBe(1);
    expect(protectedPlace.week).toBeGreaterThan(looked.week);
  });

  it("seals a chronicle on `end`, after which every choice is refused and the legacy is the score", () => {
    const sealed = go(begin(), "end");
    expect(sealed).toMatchObject({ cause: "sealed", ended: true, moves: 1 });
    expect(reasonOf(sealed, "wait", { span: "season" })).toBe(
      "the chronicle is sealed",
    );
    expect(reasonOf(sealed, "end")).toBe("the chronicle is sealed");
    expect(rules.score?.(sealed)).toEqual(expect.any(Number));
    expect(rules.score?.(begin())).toBeNull();
  });

  it("ends a chronicle at the move limit", () => {
    const walker = play(testSeed, "wanderer", maxMoves + 10);
    expect(walker.world).toMatchObject({ cause: "moves", ended: true });
    expect(walker.world.moves).toBe(maxMoves);
    expect(stepOf(walker.world, "wait", { span: "season" }).ok).toBe(false);
  });
});

describe("the nine deeds in the first village", () => {
  it("trade coin for goods, at a price", () => {
    const before = begin();
    const after = go(before, "act", deed("trade", wren, "provisions"));
    expect(after.wanderer.provisions).toBeGreaterThan(
      before.wanderer.provisions,
    );
    expect(after.wanderer.coin).toBeLessThan(before.wanderer.coin);
    expect(after.counters.trades).toBe(1);
  });

  it("offer to a person in need: a part of what they need earns trust, all of it meets the need", () => {
    const part = go(begin(), "act", deed("offer", 0));
    expect(here(part)?.people[0]?.need).toBe("coin");
    expect(here(part)?.people[0]?.trust).toBe(8);
    expect(part.counters.needsMet).toBe(0);
    const rich = shaped(begin(), (copy) => void (copy.wanderer.coin = 500));
    const met = go(rich, "act", deed("offer", 0));
    expect(here(met)?.people[0]?.need).toBe("none");
    expect(met.counters.needsMet).toBe(1);
    expect(rules.earned(met)).toContain("kind-hand");
    const empty = shaped(begin(), (copy) => void (copy.wanderer.coin = 0));
    expect(reasonOf(empty, "act", deed("offer", 0))).toBe(
      "you have no coin to give",
    );
    expect(reasonOf(empty, "act", deed("offer", wren))).toBe(
      "you have no coin to give",
    );
  });

  it("teach a child of twelve, but no more than three times", () => {
    let world = begin();
    for (let lesson = 0; lesson < 3; lesson += 1)
      world = go(world, "act", deed("teach", ansel));
    expect(world.counters.taught).toBe(3);
    expect(reasonOf(world, "act", deed("teach", ansel))).toBe(
      "Ansel has learned all you can teach",
    );
  });

  it("bribe, threaten and steal, leaving grudges", () => {
    const bribed = go(begin(), "act", deed("bribe", 0));
    expect(bribed.counters.bribes).toBe(1);
    const threatened = go(begin(), "act", deed("threaten", wren));
    expect(here(threatened)?.people[wren]?.grudge).toBeGreaterThan(0);
    const stolen = go(begin(), "act", deed("steal", wren));
    expect(stolen.wanderer.coin).toBeGreaterThanOrEqual(begin().wanderer.coin);
    expect(here(stolen)?.people[wren]?.wrongedBy).toBeGreaterThanOrEqual(0);
  });

  it("sabotage a work until it is in ruins", () => {
    let world = begin();
    world = go(world, "act", deed("sabotage", -1));
    expect(world.counters.sabotages).toBe(1);
    while (reasonOf(world, "act", deed("sabotage", -1)) === null)
      world = go(world, "act", deed("sabotage", -1));
    expect(reasonOf(world, "act", deed("sabotage", -1))).toBe(
      "the mill is already in ruins",
    );
  });
});
