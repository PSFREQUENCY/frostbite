import { replayRecord } from "@frostbite/game-sdk/replay";
import { expectVerifiedScore } from "@frostbite/test-kit/verified-score";
import { describe, expect, it } from "vitest";

import { zoriginzRules } from "../src/rules/index.ts";
import { legacyOf, legacyParts } from "../src/rules/score.ts";
import { readInput, sampleRun } from "../src/sample-run.ts";

describe("the score the platform reads from a replay", () => {
  it("is the legacy the game shows and keeps, once the chronicle has ended, and none before", () => {
    expectVerifiedScore(zoriginzRules, sampleRun(), legacyOf);
  });
});

describe("the sample run the verifier is published with", () => {
  it("replays to every milestone it claims, a whole chronicle long", () => {
    const sample = sampleRun();
    const outcome = replayRecord(zoriginzRules, sample);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(sample.claims.every((id) => outcome.earned.includes(id))).toBe(true);
    expect(sample.claims).toContain("the-long-way");
    expect(sample.claims).toContain("empty-houses");
    expect(sample.claims).toContain("old-tunnel");
    expect(outcome.score).toBeGreaterThan(0);
  });

  it("is written short, and each short input reads back as the rules take it", () => {
    expect(readInput("d")).toEqual({ data: {}, type: "dig" });
    expect(readInput("ws")).toEqual({ data: { span: "season" }, type: "wait" });
    expect(readInput("wy")).toEqual({ data: { span: "year" }, type: "wait" });
    expect(readInput("wD")).toEqual({ data: { span: "decade" }, type: "wait" });
    expect(readInput("wx")).toEqual({ data: { span: "season" }, type: "wait" });
    expect(readInput("t5")).toEqual({ data: { dir: 5 }, type: "travel" });
    expect(readInput("c+")).toEqual({ data: { dir: 1 }, type: "climb" });
    expect(readInput("c-")).toEqual({ data: { dir: -1 }, type: "climb" });
    expect(readInput("m2")).toEqual({ data: { answer: 2 }, type: "commune" });
    expect(readInput("ap-7")).toEqual({
      data: { good: "", target: -7, verb: "protect" },
      type: "act",
    });
    expect(readInput("arP12")).toEqual({
      data: { good: "provisions", target: 12, verb: "trade" },
      type: "act",
    });
    expect(readInput("aS-1").data).toMatchObject({ verb: "sabotage" });
    expect(readInput("a?3").data).toMatchObject({ target: 3, verb: "observe" });
  });

  it("scores its parts: the tunnel dug and the raids turned away among them", () => {
    const sample = sampleRun();
    const started = zoriginzRules.init(sample.seed, sample.config);
    if (!started.ok) throw new Error(started.reason);
    let state = started.state;
    for (const input of sample.inputs) {
      const stepped = zoriginzRules.step(state, input);
      if (!stepped.ok) throw new Error(stepped.reason);
      state = stepped.state;
    }
    const parts = legacyParts(state);
    expect(parts.tunnels).toBeGreaterThanOrEqual(8 * 8 + 40);
    expect(Object.values(parts).reduce((sum, part) => sum + part, 0)).toBe(
      legacyOf(state),
    );
  });
});
