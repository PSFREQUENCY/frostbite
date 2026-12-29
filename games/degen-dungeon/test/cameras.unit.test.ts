import { describe, expect, it } from "vitest";

import { adorMiddle, outAlong } from "../src/rules/ador.ts";
import { aboardFloor } from "../src/rules/constants.ts";
import { flatBehind, inFlat } from "../src/rules/flats.ts";
import { haus } from "../src/rules/haus.ts";
import { beams } from "../src/rules/invasion.ts";
import { spotNamed } from "../src/rules/places.ts";
import { rooms } from "../src/rules/rooms.ts";
import { statues } from "../src/rules/statues.ts";
import type { DayState } from "../src/rules/types.ts";
import { venues } from "../src/rules/venues.ts";
import { type ClipKind } from "../src/script/clips.ts";
import { sceneNames } from "../src/script/scenes.ts";
import type { Pose, Subject } from "../src/view/camera.ts";
import { createDirector } from "../src/view/director.ts";
import { flatHeight } from "../src/view/flat-height.ts";
import { floorHeight } from "../src/view/floors.ts";
import { asFar, fixFor, placed } from "../src/view/framing.ts";
import { hillAt } from "../src/view/hill.ts";
import { lens } from "../src/view/lens.ts";
import { deckHeight } from "../src/view/saucer-deck.ts";
import { staged } from "../src/view/scenes.ts";
import { sees, solidsOf, standable } from "../src/view/sight.ts";
import { talkMoment, talkShotAt } from "../src/view/talk-shots.ts";
import { started } from "./support/replay.ts";
import { slow } from "./support/slow.ts";

const day = started(1, 10, 2);
const heroIn = (state: DayState, y = 0): Subject => ({
  heading: 0.4,
  x: state.x / 100,
  y,
  z: state.z / 100,
});
const at = (id: string): { readonly x: number; readonly z: number } => {
  const spot = spotNamed(id);
  if (spot === undefined) throw new Error(`no ${id}`);
  return { x: spot.x, z: spot.z };
};
// Whether the camera could be there and see the face it is on.
const clear = (state: DayState, pose: Pose): boolean => {
  const face = lens.shot?.face;
  return (
    face !== undefined &&
    standable(pose.from, solidsOf(state)) &&
    sees(face, pose.from, solidsOf(state))
  );
};
const flat = flatBehind({ level: 2, x: 15_000, z: 17_100 }, "snack", "w");
const club = venues.find(({ kind }) => kind === "club");
const [shop] = rooms;
const [statue] = statues;
const [beam] = beams;
if (!flat || !club || !shop || !statue || !beam) throw new Error("no places");
const inside = inFlat(flat, 0, 250);
const store = outAlong(1, 1_250);
const inStore = { x: adorMiddle.x + store.x, z: adorMiddle.z + store.z };
const floor = hillAt(flat.out.x / 100, flat.out.z / 100) + flatHeight(flat);

describe("what a camera cannot see through", () => {
  it("is every wall, floor and roof there is, wherever the hero is", () => {
    const wall = (state: DayState, x: number, y: number, z: number): boolean =>
      solidsOf(state)(x, y, z);
    const here = (more: Partial<DayState>): DayState => ({ ...day, ...more });
    // Out in the street: the air is clear, the blocks beside it are not, the sea is, and a shop has walls, a doorway and a ceiling.
    expect(wall(day, 60, 1.6, 51)).toBe(false);
    expect(wall(day, -5, 1.6, -5)).toBe(false);
    const { door, room } = shop;
    const middle = (room.x0 + room.x1) / 200;
    const deep = (room.z0 + room.z1) / 200;
    expect(wall(day, room.x0 / 100 + 0.1, 1.6, deep)).toBe(true);
    expect(wall(day, middle, 3.5, deep)).toBe(true);
    expect(
      wall(
        day,
        (door.x0 + door.x1) / 200,
        1.6,
        (shop.north ? room.z0 : room.z1) / 100,
      ),
    ).toBe(false);
    // A landmark's hall is high; ADOR has glass between its stores, counters, and a floor between its two storeys.
    const { x, z } = club.middle;
    expect(wall(day, x / 100, 7, z / 100)).toBe(true);
    const [ax, az] = [adorMiddle.x / 100, adorMiddle.z / 100];
    expect(wall(day, ax, 1.6, az)).toBe(false);
    expect(wall(day, ax, 30, az)).toBe(true);
    const stands = (out: number, angle: number, y: number): boolean =>
      wall(day, ax + Math.cos(angle) * out, y, az + Math.sin(angle) * out);
    expect(stands(12, Math.PI / 8, 1.6)).toBe(true);
    expect(stands(17.5, 0, 1.6)).toBe(true);
    expect(stands(9.7, 0, 1.6)).toBe(false);
    expect(stands(10.15, 0.3, 1.6)).toBe(true);
    expect([stands(14.8, 0, 0.8), stands(14.8, 0, 1.6)]).toEqual([true, false]);
    // In a flat, aboard a saucer, up Haus De Savage, down the caves and in the oldest tunnel.
    const home = here({ flat, ...inside });
    const [hx, hz] = [inside.x / 100, inside.z / 100];
    expect(wall(home, hx, floor + 1.6, hz)).toBe(false);
    expect(wall(home, hx, floor + 2.6, hz)).toBe(true);
    expect(wall(home, hx, floor + 1.6, hz + 4)).toBe(true);
    const deck = here({ floor: aboardFloor, x: beam.x, z: beam.z });
    const [bx, bz] = [beam.x / 100, beam.z / 100];
    expect(wall(deck, bx + 3, deckHeight + 1.6, bz)).toBe(false);
    expect(wall(deck, bx + 10, deckHeight + 1.6, bz)).toBe(true);
    const up = here({ floor: 5, x: haus.x - 900, z: haus.z });
    const high = floorHeight(5);
    expect(wall(up, haus.x / 100, high + 1.6, haus.z / 100)).toBe(true);
    expect(wall(up, haus.x / 100 - 10, high + 1.6, haus.z / 100)).toBe(false);
    const cave = here({ x: 130_000, z: 6_000 });
    expect(wall(cave, 1_300, 1.6, 60)).toBe(false);
    expect(wall(cave, 1_300, 1.6, 110)).toBe(true);
    const tunnel = here({ gate: 1, x: 24_000, z: -3_000 });
    expect([
      wall(tunnel, 240, 2, -30),
      wall(tunnel, 246, 2, -30),
      wall(tunnel, 246, 2, -90),
    ]).toEqual([false, true, false]);
  });

  it("is a statue or somebody standing in the way, too", () => {
    const solid = solidsOf(day);
    const [x, z] = [statue.x / 100, statue.z / 100];
    expect(standable([x, 1.6, z], solid)).toBe(false);
    expect(sees([x + 3, 1.6, z], [x - 3, 1.6, z], solid)).toBe(false);
    const body = { high: 1.9, r: 0.4, x: 60, z: 51 };
    const [face, far] = [
      [58, 1.6, 51],
      [62, 1.6, 51],
    ] as const;
    expect(sees(face, far, solid)).toBe(true);
    expect(sees(face, far, solid, [body])).toBe(false);
    expect(sees([58, 3, 51], [62, 3, 51], solid, [body])).toBe(true);
    expect(standable([60, 1.6, 51], solid, [body])).toBe(false);
  });
});

describe("finding a shot its place", () => {
  it("leaves it be where it is clear, and swings it or brings it in where it is not", () => {
    const open = { face: [0, 1.6, 0], from: [3, 1.6, 0] } as const;
    const free = () => false;
    expect(fixFor([open], free)).toEqual({ lift: 0, near: 1, turn: 0 });
    const beyond = (x: number) => x > 2;
    const { near, turn } = fixFor([open], beyond);
    expect(near < 1 || turn !== 0).toBe(true);
    expect(placed(open, fixFor([open], beyond))[0]).toBeLessThan(2);
    expect(asFar(open.face, open.from, free)).toEqual(open.from);
    expect(asFar(open.face, open.from, beyond)[0]).toBeLessThan(2);
    // Shut in on every side, it is as near as a face allows.
    const shut = (x: number, _: number, z: number) => Math.hypot(x, z) > 0.5;
    expect(asFar(open.face, open.from, shut)[1]).toBeCloseTo(1.95);
    expect(fixFor([open], () => true)).toBeDefined();
    expect(fixFor([], free)).toEqual({ lift: 0, near: 1, turn: 0 });
  });

  it("films a talk over a shoulder, the reply, closer, and the two together, round and round", () => {
    const kinds = [0, 6, 9, 14, 17].map((s) => talkShotAt(true, s).kind);
    expect(kinds).toEqual(["over", "reply", "close", "two", "over"]);
    expect(talkShotAt(true, 17).index).toBe(4);
    expect(talkShotAt(false, 4)).toEqual({
      index: 0,
      kind: "alone",
      part: 0.5,
    });
    const hero = { heading: 0, x: 0, y: 0, z: 0 };
    const them = { id: "pip", x: 1.4, y: 0, z: 0 };
    const over = talkMoment("over", hero, 1.8, them, 0);
    expect(over.face[0]).toBe(1.4);
    // Behind the hero, looking past them.
    expect(over.pose.from[0]).toBeLessThan(0);
    const alone = talkMoment("alone", hero, 1.8, null, 0);
    expect([alone.face[0], alone.pose.from[0] > 0]).toEqual([0, true]);
  });
});

describe("the director", () => {
  const talks: readonly (readonly [string, Partial<DayState>, number])[] = [
    ["a loft", { talk: "home" }, 0],
    ["a shop", { talk: "offer", ...shop.counter }, 0],
    ["the street", { talk: "offer", ...at("offer-scruff") }, 0],
    ["a store", { talk: "offer", ...inStore }, 0],
    ["a flat", { flat, talk: "host", ...inside }, floor],
  ];
  it(
    "never puts a camera in a wall in a talk, wherever it is, and lights the face it is on",
    () => {
      for (const [name, more, y] of talks) {
        const director = createDirector();
        const state = { ...day, ...more };
        let good = 0;
        for (let s = 0; s < 18; s += 0.5) {
          const pose = director.shoot(state, state, heroIn(state, y), null, s);
          if (pose !== null && clear(state, pose)) good += 1;
        }
        // (A shot may brush a wall for a moment as it moves.)
        expect(good, name).toBeGreaterThan(32);
        expect(director.light.intensity, name).toBeGreaterThan(0);
      }
    },
    slow,
  );

  it("gives the camera back when nobody is talking, and lights nothing", () => {
    const director = createDirector();
    const talking = { ...day, talk: "home" };
    director.shoot(talking, talking, heroIn(talking), null, 1);
    expect(lens.shot).not.toBeNull();
    const quiet = { ...talking, talk: null };
    expect(director.shoot(quiet, quiet, heroIn(quiet), null, 2)).toBeNull();
    expect([lens.shot, director.light.intensity]).toEqual([null, 0]);
  });

  it(
    "cuts between Frost, the crowd and the hero all through the speech, and begins again",
    () => {
      const director = createDirector();
      const state = { ...day, day: 1, talk: "speech", ...at("frost") };
      const faces = new Set<string>();
      for (let s = 0; s < 24; s += 0.4) {
        const pose = director.shoot(state, state, heroIn(state), null, s);
        expect(pose).not.toBeNull();
        faces.add(
          (lens.shot?.face ?? []).map((part) => part.toFixed(1)).join(),
        );
      }
      expect(faces.size).toBeGreaterThanOrEqual(5);
    },
    slow,
  );

  it(
    "shoots every scene of the story from start to end",
    () => {
      const thief = at("rosa");
      for (const kind of sceneNames) {
        const director = createDirector();
        const real = {
          ...day,
          ...at("offer-scruff"),
          flat: kind === "climb-in" ? flat : null,
          thief: kind === "snatch" ? thief : null,
        };
        for (const part of [0, 0.35, 0.7, 1]) {
          const state = staged(real, kind, part);
          const pose = director.shoot(
            real,
            state,
            heroIn(state, state.flat === null ? 0 : floor),
            { kind, part },
            part,
          );
          expect(pose?.from.every(Number.isFinite), kind).toBe(true);
        }
      }
    },
    slow,
  );

  it(
    "swings a clip round to where there is room for it, never into a wall",
    () => {
      const kinds: readonly ClipKind[] = [
        "crane",
        "orbit",
        "push",
        "sky",
        "spin",
        "show",
      ];
      const state = { ...day, ...shop.counter };
      for (const kind of kinds) {
        const director = createDirector();
        const hero = heroIn(state);
        for (let part = 0; part <= 1; part += 0.1) {
          const pose = director.shoot(state, state, hero, { kind, part }, part);
          if (pose === null) throw new Error("no pose");
          if (kind !== "show" && kind !== "sky")
            expect(clear(state, pose), `${kind} ${String(part)}`).toBe(true);
        }
      }
    },
    slow,
  );
});
