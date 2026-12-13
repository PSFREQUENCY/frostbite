import { describe, expect, it } from "vitest";

import { effects, trackFor, tracks } from "../src/audio.ts";
import { soundFor } from "../src/feedback.ts";
import { guide } from "../src/guide.ts";
import { resultOf } from "../src/screen/result.ts";
import { sceneOf } from "../src/screen/scene.ts";
import { createRunSession } from "../src/session.ts";
import type { Entry, EntryKind } from "../src/rules/types.ts";
import { begin, shaped, testSeed } from "./support/worlds.ts";

const news = (...kinds: EntryKind[]): Entry[] =>
  kinds.map((kind, id) => ({
    cause: -1,
    id,
    kind,
    place: "",
    size: 0,
    week: 0,
    what: "",
    who: "",
  }));

describe("a chronicle as the player plays it", () => {
  it("records each accepted choice, refuses the rest without recording them, and tells each milestone once", () => {
    const earned: string[] = [];
    const session = createRunSession({
      onEarned: (id) => earned.push(id),
      seed: testSeed,
    });
    expect(session.state().moves).toBe(0);
    expect(session.act({ good: "", target: -7, verb: "protect" })).toEqual({
      ok: true,
    });
    expect(session.news().map((entry) => entry.kind)).toContain("protect");
    expect(session.act({ good: "", target: -7, verb: "steal" })).toEqual({
      ok: false,
      reason: "you cannot steal a whole settlement",
    });
    expect(session.wait("season")).toEqual({ ok: true });
    expect(session.dig()).toEqual({ ok: true });
    expect(session.travel(9)).toMatchObject({ ok: false });
    expect(session.climb(1)).toEqual({
      ok: false,
      reason: "there is no mountain here to climb",
    });
    expect(session.commune(0)).toEqual({
      ok: false,
      reason: "no Archon is listening",
    });
    expect(session.travel(0)).toEqual({ ok: true });
    expect(earned).toEqual(["first-deed", "wheel-turns", "first-stretch"]);
    expect(session.earned()).toEqual(earned);
    const record = session.record();
    expect(record.inputs.map((input) => input.type)).toEqual([
      "act",
      "wait",
      "dig",
      "travel",
      "end",
    ]);
    expect(record.claims).toEqual(earned);
    expect(record).toMatchObject({
      gameId: "zoriginz",
      seed: testSeed,
      verifier: "zoriginz",
      verifierVersion: 1,
    });
    expect(session.state().ended).toBe(true);
    expect(session.seal()).toEqual({ ok: true });
    expect(session.record().inputs).toHaveLength(5);
  });

  it("works without anyone listening for milestones", () => {
    const session = createRunSession({ seed: 5 });
    expect(session.wait("decade")).toEqual({ ok: true });
    expect(session.earned()).toContain("decade-gone");
  });
});

describe("what the player hears", () => {
  it("is the heaviest moment a choice wrote, or a step or the wind for nothing", () => {
    expect(soundFor([], "dig")).toBe("step");
    expect(soundFor([], "travel")).toBe("wind");
    expect(soundFor([], "journey")).toBe("wind");
    expect(soundFor(news("trade", "raid", "protect"), "act")).toBe("dark");
    expect(soundFor(news("summit", "relic"), "climb")).toBe("summit");
    expect(soundFor(news("arrive"), "travel")).toBe("wind");
    for (const sound of Object.values(effects))
      expect(sound.length).toBeGreaterThan(0);
  });

  it("is the living village's music, its uneasy music when troubled, and the wild's, the climb's and each Archon's", () => {
    const world = begin();
    expect(trackFor(sceneOf(world, null))).toBe(tracks.living);
    const troubled = shaped(world, (copy) => {
      const place = copy.known[0];
      if (place !== undefined)
        Object.assign(place, { banditry: 90, unrest: 90 });
    });
    expect(trackFor(sceneOf(troubled, null))).toBe(tracks.uneasy);
    const model = sceneOf(world, null);
    expect(trackFor({ ...model, mode: "wild" })).toBe(tracks.wild);
    expect(trackFor({ ...model, mode: "mountain" })).toBe(tracks.climb);
    expect(trackFor({ ...model, archon: 1, mode: "summit" })).toBe(
      tracks["archon-ash"],
    );
    expect(trackFor({ ...model, archon: 7, mode: "summit" })).toBe(
      tracks.climb,
    );
  });
});

describe("the cards around a chronicle", () => {
  it("open on the guide, for keys and for touch", () => {
    expect(guide.title).toBe("ZORIGINZ");
    expect(guide.lines).toHaveLength(3);
    expect(guide.touchLines).toHaveLength(3);
  });

  it("close on the legacy, how it ended and what it spanned", () => {
    const view = {
      best: 120,
      newBest: false,
      phase: "over",
      toast: null,
    } as const;
    const sealed = shaped(begin(), (copy) => {
      Object.assign(copy, { cause: "sealed", ended: true, week: 52 * 30 });
      copy.counters.ages = 0b101;
    });
    const card = resultOf(sealed, view);
    expect(card?.rows.map((row) => row.text)).toEqual([
      "CHRONICLE SEALED",
      expect.stringMatching(/^LEGACY \d+$/u),
      expect.any(String),
      "1 GENERATIONS, 30 YEARS, 2 AGES",
      "ENTER OR TAP TO BEGIN ANEW",
    ]);
    const timed = shaped(sealed, (copy) => void (copy.cause = "time"));
    expect(resultOf(timed, view)?.rows[0]?.text).toBe("THE LAST PAGE");
    expect(resultOf(sealed, { ...view, phase: "running" })).toBeNull();
  });
});
