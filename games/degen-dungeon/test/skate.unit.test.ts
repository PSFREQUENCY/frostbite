import { describe, expect, it } from "vitest";

import { advance } from "../src/rules/day.ts";
import { onFurniture } from "../src/rules/furniture.ts";
import { paceOf } from "../src/rules/move.ts";
import {
  between,
  bigHill,
  bowl,
  inSkatePark,
  lipBetween,
  parkHeight,
  parkMiddle,
  parkWall,
  pipes,
  rollers,
  table,
} from "../src/rules/skate-park.ts";
import { cruise, sprint } from "../src/rules/skate.ts";
import type { DayState } from "../src/rules/types.ts";
import { createBot } from "./support/bot.ts";
import { refusal, replay, started } from "./support/replay.ts";

const on = (x: number, z: number, more: Partial<DayState> = {}): DayState => ({
  ...started(1, 7, 2),
  dir: -1,
  ride: "board",
  talk: null,
  x: parkMiddle.x + x,
  z: parkMiddle.z + z,
  ...more,
});
const high = (x: number, z: number): number =>
  parkHeight(parkMiddle.x + x, parkMiddle.z + z);
const [mini, half, vert] = pipes;
if (mini === undefined || half === undefined || vert === undefined)
  throw new Error("no pipes");

describe("the skate park's lie", () => {
  it("has a bowl with a deck round it, three half pipes, each higher, and three kinds of hill, in whole centimetres", () => {
    expect(high(bowl.x, bowl.z)).toBe(0);
    expect(high(bowl.x + bowl.lip, bowl.z)).toBe(bowl.curve.tall);
    expect(high(bowl.x + bowl.deck, bowl.z)).toBe(bowl.curve.tall);
    expect(high(bowl.x + 1_000, bowl.z)).toBeGreaterThan(0);
    const lips = pipes.map((pipe) => high(pipe.x + pipe.lip, pipe.z));
    expect(lips).toEqual([110, 210, 300]);
    for (const pipe of pipes) expect(high(pipe.x, pipe.z)).toBe(0);
    expect(high(bigHill.x, bigHill.z)).toBe(bigHill.tall);
    expect(high(table.x, table.z)).toBe(table.tall);
    expect(high(rollers.x, rollers.z)).toBe(rollers.tall);
    expect(high(rollers.x + 250, rollers.z)).toBe(0);
    expect(high(rollers.x, rollers.z + 250)).toBeLessThan(rollers.tall);
    for (let x = -2_100; x <= 2_100; x += 70)
      for (let z = -2_100; z <= 2_100; z += 70)
        expect(Number.isInteger(high(x, z))).toBe(true);
    expect([high(9_000, 0), inSkatePark(0, 0)]).toEqual([0, false]);
  });

  it("walls the backs of the pipes and their ends over a step high, and keeps feet off what is too steep", () => {
    const wall = (x: number, z: number): boolean =>
      parkWall(parkMiddle.x + x, parkMiddle.z + z);
    expect(wall(half.x + half.deck, half.z)).toBe(true);
    expect(wall(half.x + half.lip, half.z + half.half)).toBe(true);
    // In at the end of it, along the bottom.
    expect(wall(half.x, half.z + half.half)).toBe(false);
    expect(wall(half.x + 20, half.z)).toBe(false);
    const steep = (x: number, z: number): boolean =>
      onFurniture(parkMiddle.x + x, parkMiddle.z + z);
    expect(steep(half.x + half.lip, half.z)).toBe(true);
    expect(steep(half.x, half.z)).toBe(false);
  });

  it("knows a lip from either side of it", () => {
    const at = (x: number, z: number) => ({
      x: parkMiddle.x + x,
      z: parkMiddle.z + z,
    });
    const out = lipBetween(
      at(half.x - half.lip + 5, half.z),
      at(half.x - half.lip - 5, half.z),
    );
    expect(out).toEqual({ out: [-1_024, 0], tall: 210 });
    expect(
      lipBetween(
        at(bowl.x, bowl.z + bowl.lip - 5),
        at(bowl.x, bowl.z + bowl.lip + 5),
      )?.out,
    ).toEqual([0, 1_024]);
    expect(lipBetween(at(0, 0), at(5, 0))).toBeNull();
    expect(lipBetween(at(half.x, 2_050), at(half.x + 900, 2_050))).toBeNull();
    const inside = (x: number, z: number): boolean =>
      between(parkMiddle.x + x, parkMiddle.z + z);
    expect([
      inside(half.x, half.z),
      inside(bowl.x, bowl.z),
      inside(420, 0),
    ]).toEqual([true, true, false]);
  });
});

describe("a board", () => {
  it("is pushed up to speed, harder at a run, rolls on let go and runs down, and is dragged to a stop", () => {
    const pushed = advance(on(420, -1_800, { dir: 4 }), 60);
    expect([pushed.roll, paceOf(pushed)]).toEqual([cruise, 19]);
    const run = advance(on(420, -1_800, { dir: 4, gait: 1 }), 60);
    expect(run.roll).toBe(sprint);
    const loose = { ...pushed, dir: -1 };
    const rolling = advance(loose, 80);
    expect(rolling.z).toBeGreaterThan(pushed.z + 200);
    expect(rolling.roll).toBeLessThan(pushed.roll);
    expect(advance(loose, 200).roll).toBe(0);
    const dragged = advance({ ...pushed, dir: 12 }, 72);
    expect(dragged.roll).toBeLessThan(rolling.roll);
    // Faster than it is pushed, it slows to it; and somebody asked a question only rolls.
    expect(advance({ ...run, gait: 0 }, 100).roll).toBeLessThan(sprint);
    expect(advance({ ...pushed, talk: "home" }, 70).roll).toBeLessThan(cruise);
  });

  it("carves round to a new way rather than turning on the spot, unless it is all but stopped", () => {
    const pushed = advance(on(420, -1_800, { dir: 4 }), 60);
    const turning = { ...pushed, dir: 0 };
    expect(advance(turning, 62).rollDir).toBe(3);
    expect(advance(turning, 70).rollDir).toBe(0);
    expect(advance(on(420, -1_800, { dir: 9 }), 1).rollDir).toBe(9);
  });

  it("goes from wall to wall of a half pipe with one way held, higher each time, up to a height", () => {
    let day = on(half.x, half.z, { dir: 0 });
    const heights: number[] = [];
    let was: DayState["air"] = null;
    for (let tick = 0; tick < 700; tick += 1) {
      day = advance(day, day.tick + 1);
      if (day.air !== null && day.air !== was) heights.push(day.air.high);
      was = day.air;
      expect(Math.abs(day.x - parkMiddle.x - half.x)).toBeLessThan(half.deck);
    }
    expect(heights.length).toBeGreaterThan(3);
    expect(Math.max(...heights)).toBeGreaterThan(heights[0] ?? 999);
    expect(Math.max(...heights)).toBeLessThanOrEqual(218);
  });

  it("drifts along the lip in the air, and comes down the way it went up", () => {
    let day = on(vert.x, vert.z - 200, { dir: 1, gait: 1 });
    while (day.air === null) day = advance(day, day.tick + 1);
    const { at, long } = day.air;
    const landed = advance(day, at + long + 1);
    expect(landed.z).toBeGreaterThan(day.z + 20);
    expect([landed.air, landed.roll > 100]).toEqual([null, true]);
    // Away from the wall it left.
    expect([5, 6, 7, 8, 9]).toContain(landed.rollDir);
  });

  it("rolls back down a wall it is too slow for, over the lip on to the deck when crouched, and up a hill a foot at a time", () => {
    const slow = advance(on(half.x + 200, half.z, { roll: 80 }), 25);
    expect(slow.rollDir).toBe(8);
    const out = advance(on(mini.x, mini.z, { dir: 0, gait: 2, roll: 260 }), 14);
    expect(out.x - parkMiddle.x - mini.x).toBeGreaterThan(mini.lip);
    expect(out.air).toBeNull();
    const climb = advance(on(bigHill.x - 560, bigHill.z, { dir: 0 }), 150);
    expect(climb.x).toBeGreaterThan(parkMiddle.x + bigHill.x - 300);
    // Across a slope it slips down it.
    const across = advance(
      on(bigHill.x - 300, bigHill.z, { dir: 4, roll: 100, rollDir: 4 }),
      12,
    );
    expect(across.x).toBeLessThan(parkMiddle.x + bigHill.x - 300);
  });

  it("turns at the lip of the bowl, and loses its speed on a wall", () => {
    let day = on(bowl.x, bowl.z, { dir: 2, gait: 1 });
    while (day.air === null) day = advance(day, day.tick + 1);
    expect(day.rollDir).toBe(10);
    const wall = on(half.x - half.deck - 60, half.z, {
      dir: 0,
      roll: 200,
    });
    const hit = advance(wall, 12);
    expect(hit.roll).toBeLessThan(200);
    expect(hit.x).toBeLessThan(parkMiddle.x + half.x - half.deck);
  });

  it("is what goes in the park: cars stay out of it, and one in it can drive out", () => {
    const car = on(420, -2_200, { dir: 4, ride: "car" });
    expect(advance(car, 30).z).toBeLessThan(parkMiddle.z - 2_090);
    const inside = on(420, -2_000, { dir: 12, ride: "car" });
    expect(advance(inside, 30).z).toBeLessThan(parkMiddle.z - 2_200);
  });

  it("is handed out at the rack, skates the day's skate, and replays to the same end", () => {
    const bot = createBot(1, 7, 2);
    bot.use("venue-5-2");
    bot.pick(0);
    expect(bot.state().ride).toBe("board");
    bot.hold(4, 90);
    bot.hold(12, 160);
    expect(bot.here().done).toContain("did-skate");
    bot.act();
    expect([bot.state().ride, bot.state().roll]).toEqual(["foot", 0]);
    expect(refusal(bot.state(), "act", { tick: bot.here().tick })).not.toBe("");
    expect(
      replay({ config: { day: 2, hero: 7 }, inputs: bot.inputs, seed: 1 }),
    ).toEqual(bot.state());
  });
});
