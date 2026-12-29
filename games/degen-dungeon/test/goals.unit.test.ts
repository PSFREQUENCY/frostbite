import { describe, expect, it } from "vitest";

import { noteFor, useOf } from "../src/page/hud.ts";
import { goalFor, talkOf } from "../src/page/words.ts";
import { questAt } from "../src/quest.ts";
import { nightTick, ticksPerSecond } from "../src/rules/constants.ts";
import { spots } from "../src/rules/places.ts";
import type { DayState } from "../src/rules/types.ts";
import { createRunSession } from "../src/session.ts";
import { skillLines } from "../src/page/skills.ts";
import { metersOf } from "../src/page/meters.ts";
import { started } from "./support/replay.ts";

const day = started(1, 7, 3);
describe("what to do now", () => {
  it("is one plain line, whatever has just come up, and the way points at the same thing", () => {
    const troubles: readonly Partial<DayState>[] = [
      { line: { at: 0, to: 1 } } as Partial<DayState>,
      { elevator: { at: 0, from: 0, to: 2 } } as Partial<DayState>,
      { done: ["repossessed"], tick: 30 },
      { dhJob: 1 },
      { flyUntil: day.tick + 90 },
      { ride: "board" },
      { drain: 5 },
      { fake: true },
      { pocket: 0, tick: nightTick - 30 * ticksPerSecond },
      { gate: 1 },
      { dash: 3, dashFrom: 1 },
      { loop: 1 },
      { ended: true },
    ];
    const said = troubles.map((trouble) => goalFor({ ...day, ...trouble }));
    for (const line of said) {
      expect(line.length).toBeGreaterThan(8);
      expect(line).not.toMatch(/undefined|\{/);
    }
    expect(new Set(said).size).toBeGreaterThan(10);
    for (const trouble of troubles.slice(3, -1)) {
      const way = questAt({ ...day, ...trouble });
      expect(Number.isFinite(way?.x)).toBe(true);
    }
    expect(questAt({ ...day, ended: true })).toBeNull();
    const thief = { x: 500, z: 900 };
    expect(
      questAt({ ...day, thief: { ...day.thief, ...thief } } as DayState),
    ).toMatchObject(thief);
  });

  it("goes through the first days' errands in turn, each at its own place", () => {
    const seen = new Set<string>();
    for (const number of [1, 2, 3, 4, 5, 6, 7])
      for (const hero of [0, 3, 7, 9]) {
        const base = started(2, hero, number);
        for (const done of [
          [],
          ["wallet-found"],
          ["wallet-found", "wallet-back", "speech", "paper", "ride", "trade"],
        ]) {
          const now = { ...base, done };
          const way = questAt(now);
          expect(way).not.toBeNull();
          seen.add(`${String(way?.x)} ${String(way?.z)}`);
          expect(goalFor(now)).not.toMatch(/undefined/);
        }
        expect(skillLines(base).length).toBeGreaterThan(0);
        expect(metersOf(base).length).toBeGreaterThan(4);
      }
    expect(seen.size).toBeGreaterThan(8);
  });

  it("says beside the picture what can be done right here, in the air, the water, a lift, on a roof or at a person", () => {
    const at = (x: number, z: number) => ({ x: x * 100, z: z * 100 });
    const here = (id: string) => {
      const spot = spots.find((one) => one.id === id);
      return { x: spot?.x ?? 0, z: spot?.z ?? 0 };
    };
    const places: readonly Partial<DayState>[] = [
      {},
      { ride: "heli" },
      { level: 2, ride: "heli" },
      { ride: "board" },
      { elevator: { at: 0, from: 0, to: 2 } },
      { floor: 1, ...at(171, 141) },
      { gun: true, form: 1 },
      { parcel: "faucet" },
      { ...here("statue"), won: true },
      { ...here("statue"), won: false },
      { ...here("faucet") },
      { loop: 1 },
      { talk: "faucet" },
    ];
    const notes = places.map((one) => noteFor({ ...day, ...one }));
    for (const note of notes) expect(note).not.toMatch(/undefined/);
    expect(new Set(notes).size).toBeGreaterThan(7);
    expect(useOf({ ...day, talk: "faucet" })).toBeNull();
    expect(useOf({ ...day, level: 2, ride: "heli" })).toBeNull();
    expect(useOf({ ...day, level: 0, ride: "heli" })).toBe("Step out");
  });

  it("asks a full crew who leaves, by name, and anyone else plainly", () => {
    const recruit = spots.find(({ kind }) => kind === "recruit")?.id ?? null;
    const alone = talkOf({ ...day, crew: [], talk: recruit });
    const full = talkOf({ ...day, crew: [2, 3], talk: recruit });
    expect(alone?.say).not.toBe(full?.say);
  });
});

describe("what a day carries in from the days before", () => {
  it("is all written down in its record, and nothing that is not there", () => {
    const plain = createRunSession({ day: 4, hero: 7, seed: 9 });
    const laden = createRunSession({
      beamups: 2,
      boon: 1,
      day: 4,
      fate: 2,
      hero: 7,
      hover: true,
      idCard: true,
      keycard: true,
      loft: 2,
      owed: true,
      seed: 9,
      skills: 3,
      won: true,
    });
    const wrote = (
      run: ReturnType<typeof createRunSession>,
    ): readonly string[] =>
      Object.keys(run.state()).length > 0
        ? Object.keys(run.record().config as object)
        : [];
    expect(wrote(plain)).toHaveLength(2);
    const last = { day: 7, dream: 1, hero: 7, seed: 9 };
    expect(wrote(createRunSession(last))).toContain("dream");
    expect(
      wrote(createRunSession({ ...last, day: 4, dream: 0, repo: true })),
    ).toContain("repo");
    expect(wrote(laden)).toHaveLength(12);
  });
});
