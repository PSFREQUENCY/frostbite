import type { RunInput } from "@frostbite/game-sdk/run-record";
import { describe, expect, it } from "vitest";

import {
  maxExplored,
  maxKnown,
  maxLedger,
  maxPeople,
  skillCap,
} from "../src/rules/constants.ts";
import { zoriginzRules as rules } from "../src/rules/index.ts";
import { here } from "../src/rules/settlements.ts";
import { goods, verbs, type World } from "../src/rules/types.ts";
import { sceneOf } from "../src/screen/scene.ts";
import { begin, shaped } from "./support/worlds.ts";

// A player that picks any choice at all, legal or not, from its own seeded dice: what the rules accept must leave the world whole, and
// what they refuse must change nothing.
function dice(seed: number) {
  let state = seed >>> 0 || 1;
  return (below: number): number => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) % below;
  };
}

function choiceFor(world: World, roll: (below: number) => number): RunInput {
  const kind = roll(100);
  if (kind < 42) {
    const people = here(world)?.people.map((one) => one.id) ?? [];
    const targets = [...people, -1, -2, -3, -4, -5, -6, -7, roll(40)];
    const verb = verbs[roll(verbs.length)] ?? "observe";
    const good =
      verb === "trade" || roll(20) === 0
        ? (goods[roll(goods.length)] ?? "")
        : "";
    const target =
      world.standoff >= 0 && roll(2) === 0
        ? world.standoff
        : (targets[roll(targets.length)] ?? -7);
    return { data: { good, target, verb }, type: "act" };
  }
  if (kind < 60) {
    const span =
      ["season", "season", "season", "year", "decade"][roll(5)] ?? "season";
    return { data: { span }, type: "wait" };
  }
  if (kind < 84) return { data: { dir: roll(8) }, type: "travel" };
  if (kind < 90)
    return { data: { dir: roll(3) === 0 ? -1 : 1 }, type: "climb" };
  if (kind < 95) return { data: { answer: roll(4) }, type: "commune" };
  return { data: {}, type: "dig" };
}

function whole(world: World): void {
  const w = world.wanderer;
  for (const value of [
    w.coin,
    w.provisions,
    w.warmth,
    w.rope,
    w.pitons,
    w.lanterns,
  ])
    expect(Number.isSafeInteger(value) && value >= 0).toBe(true);
  for (const skill of [w.composure, w.endurance, w.navigation])
    expect(skill >= 0 && skill <= skillCap).toBe(true);
  for (const value of Object.values(world.counters))
    expect(Number.isSafeInteger(value) && value >= 0).toBe(true);
  expect(world.ledger.length).toBeLessThanOrEqual(maxLedger);
  expect(world.known.length).toBeLessThanOrEqual(maxKnown);
  expect(world.explored.length).toBeLessThanOrEqual(maxExplored + 1);
  for (const place of world.known) {
    expect(place.people.filter((one) => one.alive).length).toBeLessThanOrEqual(
      maxPeople * 2,
    );
    expect(place.tunnel >= 0 && place.tunnel <= 8).toBe(true);
    for (const level of place.works)
      expect(level >= 0 && level <= 3).toBe(true);
  }
}

describe("any choices at all", () => {
  it("leave every chronicle whole, and every refusal changes nothing", () => {
    let accepted = 0;
    let refused = 0;
    for (let seed = 1; seed <= 14; seed += 1) {
      const roll = dice(seed * 7_919);
      let world = begin(seed * 104_729);
      for (let move = 0; move < 700 && !world.ended; move += 1) {
        const before = JSON.stringify(world);
        const stepped = rules.step(world, choiceFor(world, roll));
        expect(JSON.stringify(world)).toBe(before);
        if (!stepped.ok) {
          refused += 1;
          expect(stepped.reason.length).toBeGreaterThan(0);
          continue;
        }
        accepted += 1;
        expect(stepped.state.moves).toBe(world.moves + 1);
        expect(stepped.state.week).toBeGreaterThanOrEqual(world.week);
        world = stepped.state;
        if (move % 25 === 0) whole(world);
      }
      whole(world);
      const sealed = rules.step(world, { data: {}, type: "end" });
      if (!world.ended) expect(sealed.ok).toBe(true);
      if (sealed.ok)
        expect(rules.score?.(sealed.state)).toBeGreaterThanOrEqual(0);
    }
    expect(accepted).toBeGreaterThan(3_000);
    expect(refused).toBeGreaterThan(500);
  }, 60_000);
});

describe("any choices under each age an Archon can set", () => {
  it("leave every chronicle whole, whatever law the age brings", () => {
    const ages = [
      [1, 0, 0],
      [2, 0, 0],
      [0, 1, 0],
      [0, 2, 0],
      [0, 0, 1],
      [0, 0, 2],
      [1, 1, 1],
      [2, 2, 2],
    ];
    const weathers = new Set<string>();
    for (const [index, directives] of ages.entries()) {
      const roll = dice(index * 31 + 5);
      let world = shaped(begin(index * 977 + 3), (copy) => {
        copy.directives = directives;
      });
      for (let move = 0; move < 500 && !world.ended; move += 1) {
        const stepped = rules.step(world, choiceFor(world, roll));
        if (!stepped.ok) continue;
        world = stepped.state;
        if (move % 20 === 0) weathers.add(sceneOf(world, null).weather);
      }
      whole(world);
      expect(world.directives).toEqual(directives);
    }
    expect(weathers.size).toBeGreaterThan(3);
  }, 60_000);
});
