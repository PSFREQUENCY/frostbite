import { replayRecord } from "@frostbite/game-sdk/replay";
import type { RunRecord } from "@frostbite/game-sdk/run-record";
import { beforeAll, describe, expect, it } from "vitest";

import { maxMoves, maxYears, weeksPerYear } from "../src/rules/constants.ts";
import { zoriginzRules as rules } from "../src/rules/index.ts";
import { milestoneIds } from "../src/rules/milestones.ts";
import { play, type Played } from "./support/bots.ts";

const seed = 20_261_124;
const recordOf = (played: Played, at = seed): RunRecord => ({
  claims: [...played.earned.keys()],
  config: {},
  gameId: "zoriginz",
  inputs: played.inputs.map((input) => ({ ...input })),
  schemaVersion: 1,
  seed: at,
  verifier: "zoriginz",
  verifierVersion: 1,
});

// Whole chronicles, each played through the rules alone by one of the test players (`support/bots.ts`).
describe("whole chronicles", () => {
  let climber: Played;
  let rogue: Played;
  let keeper: Played;
  beforeAll(() => {
    climber = play(seed, "climber");
    rogue = play(seed, "rogue");
    keeper = play(seed, "keeper");
  });

  it("earn every milestone between the climber, the rogue and the keeper", () => {
    const earned = new Set([
      ...climber.earned.keys(),
      ...rogue.earned.keys(),
      ...keeper.earned.keys(),
    ]);
    expect([...milestoneIds].filter((id) => !earned.has(id))).toEqual([]);
    expect(milestoneIds).toHaveLength(28);
    expect(new Set(milestoneIds).size).toBe(28);
  });

  it("stand on all three summits, set ages and find a frozen relic, all as the climber", () => {
    const { world } = climber;
    expect(world.counters.summits).toBe(7);
    expect(world.directives.every((slot) => slot > 0)).toBe(true);
    expect(world.counters.relics).toBeGreaterThan(0);
    expect(world.counters.echoes).toBeGreaterThanOrEqual(100);
    expect(climber.earned.has("three-ages")).toBe(true);
  });

  it("dig the long way out and turn a raid away, as the rogue, and reopen an old tunnel as the keeper's heir", () => {
    expect(rogue.world.counters.tunnelled).toBe(8);
    expect(rogue.world.counters.sheltered).toBeGreaterThan(0);
    expect(rogue.world.ledger.some((entry) => entry.kind === "sheltered")).toBe(
      true,
    );
    expect(keeper.world.counters.reopened).toBeGreaterThan(0);
    expect(keeper.earned.has("blood-remembers")).toBe(true);
    expect(keeper.earned.has("debt-repaid")).toBe(true);
  });

  it("each replay to the milestones it claims, with the score the rules give, and run the full span of years", () => {
    for (const played of [climber, rogue, keeper]) {
      const outcome = replayRecord(rules, recordOf(played));
      expect(outcome).toMatchObject({
        ok: true,
        score: rules.score?.(played.world) ?? null,
      });
      expect(played.inputs.length).toBeLessThanOrEqual(maxMoves);
    }
    expect([climber, rogue, keeper].map(({ world }) => world.ended)).toEqual([
      false,
      true,
      true,
    ]);
    expect(rogue.world.cause).toBe("time");
    expect(Math.floor(rogue.world.week / weeksPerYear)).toBe(maxYears);
  });

  it("earn on replay only what they earned in play", () => {
    const outcome = replayRecord(rules, recordOf(rogue));
    expect(outcome.ok && outcome.earned.includes("obsidian-echoes")).toBe(
      false,
    );
    expect(outcome.ok && outcome.earned.includes("the-long-way")).toBe(true);
  });
});

describe("the same seed and choices", () => {
  it("always play out the same chronicle, and another seed another world", () => {
    const one = play(7, "keeper", 400);
    const two = play(7, "keeper", 400);
    expect(two.inputs).toEqual(one.inputs);
    expect(two.world).toEqual(one.world);
    const other = play(8, "keeper", 400);
    expect(
      other.world.wanderer.name === one.world.wanderer.name &&
        other.world.ledger.length === one.world.ledger.length,
    ).toBe(false);
  });

  it("let the idler wait out a whole chronicle, earning time's milestones and no deed's", () => {
    const idler = play(seed, "idler");
    expect(idler.world.ended).toBe(true);
    expect(idler.earned.has("long-count")).toBe(true);
    expect(idler.earned.has("first-deed")).toBe(false);
    expect(idler.world.counters.deeds).toBe(0);
  });

  it("let the wanderer walk until the move limit, knowing more of the world than it began with", () => {
    const wanderer = play(seed, "wanderer", maxMoves + 10);
    expect(wanderer.world.ended).toBe(true);
    expect(wanderer.inputs.length).toBeLessThanOrEqual(maxMoves);
    expect(wanderer.world.explored.length).toBeGreaterThan(20);
    expect(wanderer.earned.has("known-world")).toBe(true);
  });
});
