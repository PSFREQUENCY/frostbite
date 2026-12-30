import { Quaternion, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";

import { advance } from "../src/rules/day.ts";
import { parkMiddle, pipes, rails, railTall } from "../src/rules/skate-park.ts";
import type { DayState } from "../src/rules/types.ts";
import { buildActor, heightOf } from "../src/view/actor.ts";
import { hillAt } from "../src/view/hill.ts";
import {
  airs,
  flat,
  framed,
  popHeight,
  popPitch,
  pushFoot,
  railUnder,
  scooped,
} from "../src/view/skate-moves.ts";
import { createSkating, type Skate } from "../src/view/skating.ts";
import { buildTrickWords } from "../src/view/trick-words.ts";
import { started } from "./support/replay.ts";

const on = (x: number, z: number, more: Partial<DayState> = {}): DayState => ({
  ...started(1, 7, 2),
  dir: -1,
  ride: "board",
  talk: null,
  x: parkMiddle.x + x,
  z: parkMiddle.z + z,
  ...more,
});
const [, half] = pipes;
const [rail] = rails;
if (half === undefined || rail === undefined) throw new Error("no park");
const up = new Vector3(0, 1, 0);
// Down the flat of the park, clear of its rails.
const open = 520;

// Skates a while, a frame for every tick (thirty a second), asking for a jump at the ticks given, and hands every frame to be looked at.
const dt = 1 / 30;
function skate(
  from: DayState,
  ticks: number,
  jumps: readonly number[],
  look: (skate: Skate, day: DayState, tick: number) => void,
): string[] {
  const skating = createSkating();
  const tricks: string[] = [];
  let day = from;
  for (let tick = 0; tick < ticks; tick += 1) {
    if (jumps.includes(tick)) skating.jump();
    const [x, z] = [day.x / 100, day.z / 100];
    const heading = (day.rollDir * Math.PI) / 8;
    const now = skating.ride(
      day,
      { heading, x, y: hillAt(x, z), z },
      1.8,
      tick * dt,
      dt,
    );
    if (now === null) throw new Error("off the board");
    if (now.trick !== null) tricks.push(now.trick);
    look(now, day, tick);
    day = advance(day, day.tick + 1);
  }
  return tricks;
}

describe("the moves on a board", () => {
  it("pop up and down again, nose up first, and bring the foot back to the board after a push", () => {
    expect([popHeight(0, 1), popHeight(0.5, 1), popHeight(1, 1)]).toEqual([
      0, 1, 0,
    ]);
    expect([popPitch(0), popPitch(1)]).toEqual([0, 0]);
    expect(popPitch(0.2)).toBeGreaterThan(0.5);
    expect(popPitch(0.45)).toBeLessThan(0.2);
    expect(popPitch(0.75)).toBeLessThan(0);
    const [start, down, back, end] = [0, 0.26, 0.6, 1].map(pushFoot);
    start?.forEach((part, k) => {
      expect(part).toBeCloseTo(end?.[k] ?? 9);
    });
    expect([down?.[1], back?.[1]]).toEqual([0, 0]);
    // Down ahead of them, and away behind.
    expect(down?.[2]).toBeGreaterThan(back?.[2] ?? 9);
    const made = [...flat, ...scooped, ...airs].map(({ name }) => name);
    expect(new Set(made).size).toBe(made.length);
  });

  it("find a rail only along it, and keep a board square to what it is on", () => {
    const [x, z] = [
      (parkMiddle.x + rail.x) / 100,
      (parkMiddle.z + rail.z) / 100,
    ];
    expect(railUnder(x, z, Math.PI / 2)?.y).toBe(railTall / 100);
    expect(railUnder(x, z, 0)).toBeNull();
    expect(railUnder(x + 2, z, Math.PI / 2)).toBeNull();
    const slope = new Vector3(0.4, 0.9, 0).normalize();
    const turn = framed(new Vector3(0, 0, 1), slope, new Quaternion());
    expect(up.clone().applyQuaternion(turn).distanceTo(slope)).toBeLessThan(
      1e-6,
    );
  });
});

describe("somebody on a board", () => {
  it("is on it only while they have one", () => {
    const skating = createSkating();
    const at = { heading: 0, x: 0, y: 0, z: 0 };
    expect(
      skating.ride({ ...on(420, -1_800), ride: "foot" }, at, 1.8, 0, dt),
    ).toBeNull();
    expect(skating.ride(on(420, -1_800), at, 1.8, 1, dt)).not.toBeNull();
  });

  it("puts a foot to the ground to push till they are up to speed, crouches to duck, and leans into a turn", () => {
    let pushes = 0;
    let down = false;
    skate(on(420, -1_800, { dir: 4 }), 70, [], ({ rider }, day) => {
      const low = rider.feet[1].y - hillAt(day.x / 100, day.z / 100) < 0.06;
      if (low && !down) pushes += 1;
      down = low;
    });
    expect(pushes).toBeGreaterThan(1);
    const seat = (gait: 0 | 1 | 2): number => {
      let high = 0;
      skate(on(420, -1_800, { gait }), 30, [], ({ rider, board }) => {
        high = rider.at.y - board.at.y;
      });
      return high;
    };
    expect(seat(2)).toBeLessThan(seat(0) - 0.1);
    let lean = 0;
    const fast = advance(on(420, -1_800, { dir: 4, gait: 1 }), 60);
    skate({ ...fast, dir: 0 }, 14, [], ({ rider }) => {
      lean = Math.max(lean, up.angleTo(rider.up));
    });
    expect(lean).toBeGreaterThan(0.08);
  });

  it("pops an ollie, flips it when asked again, and scoops it round from a crouch", () => {
    const rolling = advance(on(open, -1_800, { dir: 4 }), 60);
    const heights: number[] = [];
    let over = 0;
    const tricks = skate(rolling, 40, [4, 8, 12], ({ air, board }) => {
      heights.push(air);
      over = Math.min(
        over,
        up.clone().applyQuaternion(board.turn).dot(up) - 0.2,
      );
    });
    expect(tricks).toEqual(["OLLIE", "KICKFLIP", "360 FLIP"]);
    expect(Math.max(...heights)).toBeGreaterThan(0.4);
    expect(heights.at(-1)).toBe(0);
    // Right over, wheels to the sky, on its way round.
    expect(over).toBeLessThan(-0.8);
    // Too late to change it once they are nearly down, and in time for another when they are.
    expect(skate(rolling, 60, [4, 20, 40], () => undefined)).toEqual([
      "OLLIE",
      "OLLIE",
    ]);
    expect(skate({ ...rolling, gait: 2 }, 30, [4, 8], () => undefined)).toEqual(
      ["POP SHOVE-IT", "HEELFLIP"],
    );
  });

  it("comes down on a rail and grinds along it", () => {
    const along = on(rail.x, rail.z - 260, { dir: 4, roll: 190, rollDir: 4 });
    let most = 0;
    const tricks = skate(along, 60, [2], ({ air, board }, day) => {
      if (railUnder(day.x / 100, day.z / 100, Math.PI / 2) === null) return;
      if (Math.abs(board.at.x * 100 - parkMiddle.x - rail.x) < 1)
        most = Math.max(most, air);
    });
    expect(tricks.slice(0, 2)).toEqual(["OLLIE", "50-50 GRIND"]);
    expect(most).toBeGreaterThan(railTall / 100 - 0.05);
  });

  it("goes over the lip of a half pipe and round in the air, a hand on the board when asked, and further round when asked more", () => {
    const pumped = advance(on(half.x, half.z, { dir: 0 }), 400);
    let day = pumped;
    while (day.air !== null) day = advance(day, day.tick + 1);
    let until = 0;
    for (let next = day; next.air === null; until += 1)
      next = advance(next, next.tick + 1);
    let [grabs, high, upside] = [0, 0, 1];
    const watch = ({ air, board, rider }: Skate): void => {
      if (rider.grab !== null) grabs += 1;
      high = Math.max(high, air);
      upside = Math.min(
        upside,
        new Vector3(0, 0, 1).applyQuaternion(board.turn).y,
      );
    };
    const plain = skate(day, until + 24, [], watch);
    expect([plain[0], grabs]).toEqual(["FRONTSIDE AIR", 0]);
    expect(high).toBeGreaterThan(0.5);
    // Up nose first, and down nose first.
    expect(upside).toBeLessThan(-0.6);
    const asked = skate(day, until + 24, [until + 2, until + 5], watch);
    expect(asked.slice(0, 3)).toEqual(["FRONTSIDE AIR", "INDY GRAB", "540"]);
    expect(grabs).toBeGreaterThan(0);
  });

  it("stands every kind of hero on it, feet to the deck, whether or not their feet were ever measured", () => {
    const riders = [0, 2, 3, 6, 10].map((hero) => ({
      actor: buildActor(hero),
      hero,
    }));
    const pumped = advance(on(half.x, half.z, { dir: 0 }), 200);
    for (const { actor, hero } of riders) {
      skate(pumped, 40, [], ({ rider }) => {
        actor.move(0, 0, dt);
        actor.stand(rider, heightOf(hero));
      });
      const { position, quaternion } = actor.root;
      expect(position.distanceTo(new Vector3())).toBeGreaterThan(1);
      expect(quaternion.length()).toBeCloseTo(1);
    }
    const [first] = riders;
    if (first === undefined) return;
    const skating = createSkating();
    skating.jump();
    skating.jump();
    const at = { heading: 0, x: parkMiddle.x / 100, y: 0, z: 200 };
    const now = skating.ride(on(420, -1_800), at, 1.8, 0, dt);
    if (now !== null)
      first.actor.stand({ ...now.rider, grab: now.board.at }, 1.8);
    expect(now?.trick).toBe("OLLIE");
  });
});

describe("the name of a trick", () => {
  it("goes up over the rider, counts a line of them, and is gone in a moment", () => {
    vi.stubGlobal("document", undefined);
    const words = buildTrickWords();
    const at = new Vector3(1, 2, 3);
    words.show(null, at, 0);
    expect(words.sprite.visible).toBe(false);
    words.show("OLLIE", at, 1);
    const once = words.sprite.material;
    expect([words.sprite.visible, words.sprite.position.x]).toEqual([true, 1]);
    words.show("KICKFLIP", at, 2);
    expect(words.sprite.material).not.toBe(once);
    words.show(null, at, 2.6);
    const later = words.sprite.position.y;
    expect(later).toBeGreaterThan(2);
    words.show(null, null, 2.7);
    expect(words.sprite.visible).toBe(false);
    words.show(null, at, 4);
    expect(words.sprite.visible).toBe(false);
    // The same one again after a rest is the same picture; a long line of new ones makes way for itself.
    words.show("OLLIE", at, 20);
    expect(words.sprite.material).toBe(once);
    for (let k = 0; k < 50; k += 1) words.show("540", at, 21 + k * 0.5);
    expect(words.sprite.visible).toBe(true);
    vi.unstubAllGlobals();
  });
});
