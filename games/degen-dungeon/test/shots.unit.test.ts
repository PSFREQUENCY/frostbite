import { describe, expect, it } from "vitest";

import { roofLevel } from "../src/rules/climb.ts";
import { aboardFloor } from "../src/rules/constants.ts";
import { flatBehind, flatPlaces, inFlat } from "../src/rules/flats.ts";
import { beams } from "../src/rules/invasion.ts";
import { letterTop, peak, seatNear } from "../src/rules/mountain.ts";
import { spotNamed } from "../src/rules/places.ts";
import { rooms } from "../src/rules/rooms.ts";
import { parkMiddle, pipes } from "../src/rules/skate-park.ts";
import type { DayState } from "../src/rules/types.ts";
import { fans, gathered, moodOf, speeching } from "../src/view/fans.ts";
import { deckHeight } from "../src/view/saucer-deck.ts";
import {
  atWindow,
  createFacing,
  intentFor,
  roomFor,
} from "../src/view/shot.ts";
import { standAt } from "../src/view/stand.ts";
import { started } from "./support/replay.ts";

const day: DayState = { ...started(1, 7, 2), talk: null, tick: 60 };
const street = { x: 6_000, z: 5_100 };
const flat = flatBehind({ level: 2, x: 15_000, z: 17_100 }, "empty", "w");
const [pipe] = pipes;
const [beam] = beams;

const scruff = spotNamed("offer-scruff");
if (!flat || !pipe || !beam || !scruff) throw new Error("no places");
const sill = inFlat(flat, ...flatPlaces.window);

describe("which way the hero is turned", () => {
  it("is the way they last went, the way a board rolls, straight in at a window and out over the town from it", () => {
    const facing = createFacing();
    // They wake facing their own door.
    expect(Math.abs(facing({ ...day, dir: -1, tick: 1 }))).toBeCloseTo(
      Math.PI / 2,
    );
    expect(facing({ ...day, ...street, dir: 4 })).toBeCloseTo(Math.PI / 2);
    expect(facing({ ...day, ...street, dir: -1 })).toBeCloseTo(Math.PI / 2);
    const board = { ...day, ...street, ride: "board", rollDir: 8 } as const;
    expect(facing({ ...board, dir: 0, roll: 90 })).toBeCloseTo(Math.PI);
    expect(facing({ ...board, dir: 0, roll: 0 })).toBe(0);
    const inside = { ...day, ...inFlat(flat, 0, 250), dir: -1, flat };
    const into = Math.atan2(flat.south, flat.east);
    expect(facing(inside)).toBeCloseTo(into);
    const looking = { ...inside, ...sill };
    expect(atWindow(looking)).toBe(true);
    expect(Math.cos(facing(looking) - into)).toBeCloseTo(-1);
  });

  it("is toward whoever they are talking to", () => {
    const talking = { ...day, talk: "offer", x: scruff.x, z: scruff.z };
    const them = standAt(scruff);
    expect(createFacing()(talking)).toBeCloseTo(
      Math.atan2(them.z - scruff.z / 100, them.x - scruff.x / 100),
    );
  });
});

describe("which shot a moment calls for", () => {
  it("is a talk's, a close-up, the sky, a ride's, a window's, a letter's, or the one behind the shoulder", () => {
    const top = letterTop(seatNear(peak.z));
    const cases: readonly (readonly [string, Partial<DayState>, boolean?])[] = [
      ["talk", { talk: "home" }],
      ["hands", {}, true],
      ["sky", { ride: "heli" }],
      ["sky", { line: { from: 0, to: 1, until: 99 } as never }],
      ["sky", { beamed: 5 }],
      ["ride", { ride: "car" }],
      ["follow", { ride: "board" }],
      [
        "ride",
        {
          ride: "board",
          x: parkMiddle.x + pipe.x,
          z: parkMiddle.z + pipe.z,
        },
      ],
      ["ride", { gate: 1 }],
      ["window", { ...sill, dir: -1, flat }],
      ["vista", { ...top, level: roofLevel }],
      ["follow", {}],
    ];
    for (const [intent, more, closeUp = false] of cases)
      expect(
        intentFor({ ...day, ...street, ...more }, closeUp),
        JSON.stringify(more),
      ).toBe(intent);
  });

  it("knows the room there is: walls to keep off indoors, a deck's edge, a flat's four walls, and how fast they go", () => {
    const room = (more: Partial<DayState>) =>
      roomFor({ ...day, ...street, ...more }, 0.5);
    expect(room({})).toMatchObject({
      indoors: false,
      low: false,
      open: 0.5,
      sealed: null,
      speed: 0,
    });
    expect(room({ dir: 4, gait: 1 }).speed).toBe(0.6);
    expect(room({ ride: "bike" }).speed).toBe(1);
    expect(room({ gait: 2 }).low).toBe(true);
    const [shop] = rooms;
    if (shop === undefined) return;
    const indoors = room(shop.counter);
    const face = [shop.counter.x / 100, 1.6, shop.counter.z / 100] as const;
    expect(indoors.indoors).toBe(true);
    // Straight up through the ceiling is as far as the ceiling.
    expect(indoors.clear?.(face, [face[0], 9, face[2]])[1] ?? 9).toBeLessThan(
      3.1,
    );
    const home = room({ ...inFlat(flat, 0, 250), flat });
    expect(home.sealed?.reach).toBeLessThan(3);
    const deck = room({ floor: aboardFloor, x: beam.x, z: beam.z });
    expect([deck.indoors, deck.sealed?.floor]).toEqual([true, deckHeight]);
  });
});

describe("the people Frost speaks to", () => {
  it("shout till he begins, listen while he does, and cheer at the end of it", () => {
    const loud = { talk: null };
    expect([
      moodOf(loud, null, 0),
      moodOf({ talk: "speech" }, null, 0),
      moodOf({ talk: "speech-3" }, null, 0),
      moodOf(loud, "speech", 0),
      moodOf(loud, "speech", 4),
      moodOf(loud, "speech", 8),
      moodOf(loud, "speech-done", 0),
    ]).toEqual(["loud", "hush", "cheer", "loud", "hush", "cheer", "cheer"]);
    expect(speeching({ talk: "home" })).toBe(false);
  });

  it("are there on the first morning only, faces to him, and he talks only once they are quiet", () => {
    const first = started(1, 7, 1);
    for (const mood of ["loud", "hush", "cheer"] as const) {
      const all = gathered(first, mood);
      expect(all.map(({ id }) => id)).toEqual([
        "frost",
        ...fans.map(({ id }) => id),
      ]);
      expect(all[0]?.talking).toBe(mood !== "loud");
      for (const one of all.slice(1))
        expect(one.face).toMatchObject({ x: all[0]?.x, z: all[0]?.z });
    }
    expect(gathered({ ...first, done: ["speech"] }, "hush")).toEqual([]);
    expect(gathered(day, "loud")).toEqual([]);
  });
});
