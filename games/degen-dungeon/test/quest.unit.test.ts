import { describe, expect, it } from "vitest";

import { goalFor, questLineOf } from "../src/page/words.ts";
import { questAt } from "../src/quest.ts";
import { aboardFloor, nightTick } from "../src/rules/constants.ts";
import { beams, invasionTick } from "../src/rules/invasion.ts";
import { spotNamed } from "../src/rules/places.ts";
import { crewWanted, questOf, questsOn } from "../src/rules/story.ts";
import type { DayState } from "../src/rules/types.ts";
import { started } from "./support/replay.ts";

const told = ["speech", "wallet-found"];

describe("the way to the next thing to do", () => {
  it("leads through the first two days and the last, quest by quest, each to its own place", () => {
    const first = started(1, 7, 1);
    // (The rent comes first while it is owed and there is enough for it.)
    const second = { ...started(1, 7, 2), done: ["rent-paid"] };
    const days: readonly (readonly [string, DayState, string | null])[] = [
      ["speech", first, "frost"],
      ["wallet", { ...first, done: ["speech"] }, "wallet"],
      ["wallet", { ...first, done: told }, "pearl"],
      ["paper", { ...first, done: [...told, "wallet-returned"] }, "faucet"],
      ["gig", { ...second, parcel: "faucet" }, "faucet"],
      ["gig", second, null],
      ["ride", { ...second, gigs: 1 }, null],
      ["trade", { ...second, gigs: 1, rides: 1 }, "chart"],
      ["dash", { ...started(1, 7, 6), beat: 1, done: ["rent-paid"] }, "dash"],
      ["crew", { ...started(1, 7, 7), crew: [] }, null],
    ];
    for (const [quest, day, place] of days) {
      expect(questOf(day)).toBe(quest);
      const at = questAt(day);
      expect(at, quest).not.toBeNull();
      if (place !== null) {
        const { x, z } = spotNamed(place) ?? { x: -1, z: -1 };
        expect(at, quest).toMatchObject({ x, z });
      }
      expect(goalFor(day)).not.toMatch(/undefined/u);
    }
  });

  it("leads to a crewmate first, where a beat needs one, and home once everything is told", () => {
    let helped = 0;
    for (let hero = 0; hero < 10; hero += 1)
      for (const number of [3, 4, 5, 6, 7])
        for (const beat of [0, 1, 2]) {
          const day = { ...started(1, hero, number), beat };
          if (crewWanted(day).length > 0) helped += 1;
          expect(questAt(day)).not.toBeNull();
          for (const quest of questsOn(number))
            expect(questLineOf(day, quest)).not.toMatch(/undefined/u);
        }
    expect(helped).toBeGreaterThan(0);
  });

  it("leads to what is urgent first: the saucers' gifts, the drain, a job, the landlord, a trip back", () => {
    const day = started(1, 7, 3);
    const saucers = { ...day, tick: invasionTick };
    const glow = questAt(saucers);
    const pizza = questAt({ ...saucers, done: ["item-glow"] });
    const beam = questAt({ ...saucers, bag: 5 });
    expect(new Set([glow, pizza, beam].map((at) => at?.x)).size).toBe(3);
    const states: readonly Partial<DayState>[] = [
      { fake: true },
      { drain: 5 },
      { dhJob: 1 },
      { dhJob: 2 },
      { gate: 3 },
      { dash: 1 },
      { loop: 1 },
      { ended: true },
    ];
    const ways = states.map((state) => questAt({ ...day, ...state }));
    expect(ways.at(-1)).toBeNull();
    expect(ways.slice(0, -1).every((at) => at !== null)).toBe(true);
    for (const state of [...states, { flyUntil: 900 }, { beamed: 3 }])
      expect(goalFor({ ...day, ...state })).not.toMatch(/undefined/u);
  });

  it("says and shows what is urgent in its own place: aboard, locked out, owing at nightfall, broke, on a train or a board", () => {
    const [ship] = beams;
    if (ship === undefined) throw new Error("no saucers");
    const day: DayState = { ...started(1, 7, 3), talk: null, tick: 90 };
    const deck = { ...day, floor: aboardFloor, x: ship.x, z: ship.z };
    const [empty, laden] = [deck, { ...deck, bag: 3 }].map((one) => ({
      at: questAt(one),
      line: goalFor(one),
    }));
    // With something to offer, to the envoy; with nothing, the pad down.
    expect(laden?.at).not.toEqual(empty?.at);
    expect([empty?.line, laden?.line]).toEqual([
      expect.stringMatching(/beam down/u),
      expect.stringMatching(/envoy/u),
    ]);
    const landlord = spotNamed("landlord-7");
    const bed = spotNamed("home-7");
    const till = spotNamed("till-7");
    const at = (more: Partial<DayState>) => {
      const to = questAt({ ...day, ...more });
      return to === null ? null : { x: to.x, z: to.z };
    };
    const of = (spot: typeof bed) =>
      spot === undefined ? null : { x: spot.x, z: spot.z };
    expect(at({ done: ["evicted"], drain: 9 })).toEqual(of(landlord));
    expect(at({ drain: 9 })).toEqual(of(bed));
    const late = {
      ...started(1, 7, 2),
      pocket: 0,
      talk: null,
      tick: nightTick - 30,
    };
    expect(at({ ...late, pocket: 9_000 })).toEqual(of(landlord));
    // The till first, if there is something in it and the pocket is short.
    expect(at({ ...late, tillAt: 0 })).toEqual(of(till));
    expect(at({ ...late, tillAt: nightTick })).toEqual(of(landlord));
    const line = (more: Partial<DayState>) => goalFor({ ...day, ...more });
    const lines = [
      { done: ["evicted"] },
      { done: ["repossessed"] },
      { ride: "board" as const, skated: 0 },
      { line: { from: 0, to: 3, until: 900 } as never },
      { elevator: { to: 20 } as never },
      late,
    ].map(line);
    expect(new Set(lines).size).toBe(lines.length);
    for (const one of lines) expect(one).not.toMatch(/undefined|NaN/u);
  });
});
