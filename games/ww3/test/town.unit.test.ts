import { describe, expect, it } from "vitest";

import {
  daysLine,
  homeOf,
  neighbourName,
  promptFor,
} from "../src/app-spots.ts";
import { idOf } from "../src/rules/fighters.ts";
import { choose, startRoad } from "../src/rules/road/road.ts";
import { phase, type RoadState } from "../src/rules/road/types.ts";
import { townWords } from "../src/ui/town-words.ts";
import {
  doorAt,
  frontAngle,
  frontOf,
  fronts,
  neighbourSpots,
  ring,
  rooms,
  spotAt,
  turnTo,
} from "../src/world/street.ts";
import {
  createWalker,
  inside,
  lookOf,
  outside,
  walk,
  walkTo,
  walkSpeed,
} from "../src/world/walker.ts";

// The hometown as a place to walk: a ring that goes all the way round, its doors and neighbours, walking it as the camera sees it, the
// tap-to-walk that follows the ring, and what each spot offers on the Road as it stands.

const right = 0;
const up = 2;
const down = 6;
const onTheRoad = (): RoadState => {
  const road = startRoad(9);
  expect(choose(road, idOf("freddy-frost"))).toBeNull();
  return road;
};

describe("the ring town", () => {
  it("has a front for home, five stores, the park, four gyms and the shuttle, each with a door on the ring", () => {
    expect(fronts.map((front) => front.kind)).toEqual([
      "home",
      ...Array<string>(5).fill("store"),
      "park",
      ...Array<string>(4).fill("gym"),
      "shuttle",
    ]);
    for (let at = 0; at < fronts.length; at += 1) {
      const [x, z] = doorAt(at);
      expect(Math.hypot(x, z)).toBeCloseTo(ring.doors);
      expect(spotAt("town", x, z)).toEqual({ at, kind: "front" });
    }
    expect(frontOf("gym", 3)).toBe(10);
    expect(frontOf("gym", 9)).toBe(-1);
    for (const [at, [x, z]] of neighbourSpots.entries())
      expect(spotAt("town", x, z)).toEqual({ at, kind: "neighbour" });
    expect(spotAt("town", 0, 0)).toBeNull();
    expect(spotAt("store", 2.6, -1.4)).toEqual({ kind: "counter" });
    expect(spotAt("home", -4, -0.9)).toEqual({ kind: "bed" });
    expect(spotAt("home", -0.2, -1)).toEqual({ kind: "tv" });
    expect(spotAt("home", 0, 4.2)).toEqual({ kind: "exit" });
    expect(turnTo(0.1, Math.PI * 2 - 0.1)).toBeCloseTo(-0.2);
    expect(turnTo(Math.PI * 2 - 0.1, 0.1)).toBeCloseTo(0.2);
  });

  it("walks round the ring for ever on right, out to the fronts on up and in to the plaza on down", () => {
    const walker = createWalker();
    const start = Math.atan2(walker.z, walker.x);
    expect(start).toBeCloseTo(frontAngle(0));
    walk(walker, 8, 0.2);
    expect(walker.moving).toBe(false);
    let travelled = 0;
    let last = start;
    for (let frame = 0; frame < 400; frame += 1) {
      walk(walker, right, 0.2);
      const now = Math.atan2(walker.z, walker.x);
      travelled += turnTo(last, now);
      last = now;
    }
    expect(travelled).toBeGreaterThan(Math.PI * 2);
    expect(walker.moving).toBe(true);
    for (let frame = 0; frame < 60; frame += 1) walk(walker, up, 1);
    expect(Math.hypot(walker.x, walker.z)).toBeCloseTo(ring.outer);
    for (let frame = 0; frame < 60; frame += 1) walk(walker, down, 1);
    expect(Math.hypot(walker.x, walker.z)).toBeCloseTo(ring.inner);
    expect(lookOf(walker)).toBeCloseTo(Math.atan2(walker.z, walker.x));
  });

  it("keeps the walker inside a room's walls, looking in", () => {
    const walker = createWalker();
    inside(walker, "store", 3);
    expect(walker.where).toBe("store");
    expect(walker.store).toBe(3);
    expect(lookOf(walker)).toBeCloseTo(-Math.PI / 2);
    for (let frame = 0; frame < 40; frame += 1) walk(walker, up + 1, 1);
    expect(walker.z).toBe(rooms.store.minZ);
    expect(walker.x).toBe(rooms.store.minX);
    inside(walker, "home");
    for (let frame = 0; frame < 40; frame += 1) walk(walker, down, 1);
    expect(walker.z).toBe(rooms.home.maxZ);
    outside(walker, 4);
    expect(walker.where).toBe("town");
    expect(spotAt("town", walker.x, walker.z)).toEqual({
      at: 4,
      kind: "front",
    });
  });

  it("walks to a door the short way round, at walking pace, and stops there", () => {
    const walker = createWalker();
    const park = frontOf("park", 0);
    const gym = frontOf("gym", 3);
    let frames = 0;
    while (!walkTo(walker, frontAngle(gym), 0.1) && frames < 500) frames += 1;
    expect(spotAt("town", walker.x, walker.z)).toEqual({
      at: gym,
      kind: "front",
    });
    const arc = Math.abs(turnTo(frontAngle(0), frontAngle(gym))) * ring.doors;
    expect(frames * walkSpeed * 0.1).toBeGreaterThan(arc * 0.9);
    expect(frames * walkSpeed * 0.1).toBeLessThan(arc * 1.2);
    expect(walker.moving).toBe(false);
    expect(walkTo(walker, frontAngle(park), 0.1)).toBe(false);
    expect(walker.moving).toBe(true);
  });
});

describe("what each spot offers", () => {
  it("names the doors, the people and the rooms' spots, and says when one is shut", () => {
    const road = onTheRoad();
    const front = (at: number) => promptFor({ at, kind: "front" }, road);
    expect(promptFor(null, road)).toBeNull();
    expect(front(99)).toBeNull();
    expect(front(0)).toEqual([townWords.goHome, true]);
    expect(front(1)?.[0]).toContain("GM Café");
    expect(front(frontOf("park", 0))?.[1]).toBe(true);
    expect(front(frontOf("gym", 0))?.[0]).toContain(townWords.trainAt);
    expect(front(frontOf("shuttle", 0))).toEqual([
      townWords.shuttleLater,
      false,
    ]);
    for (const kind of ["counter", "tv", "bed", "exit"] as const)
      expect(promptFor({ kind }, road)?.[1]).toBe(true);
    expect(promptFor({ at: 0, kind: "neighbour" }, road)?.[0]).toContain(
      neighbourName(road, 0),
    );
    road.calm = 3;
    expect(front(frontOf("park", 0))).toEqual([townWords.rested, false]);
    road.phase = phase.gym;
    expect(front(1)?.[1]).toBe(false);
    road.week = 5;
    expect(front(frontOf("gym", 0))).toEqual([townWords.gymsShut, false]);
    expect(front(frontOf("shuttle", 0))).toEqual([townWords.shuttle, true]);
  });

  it("says how the days and the Flow streak are going, and finds the wrestler's hometown and neighbours", () => {
    const road = onTheRoad();
    expect(daysLine(road)).toContain(townWords.flowStreak);
    road.flow = 1;
    expect(daysLine(road)).toContain(townWords.flowReady);
    expect(homeOf(road)).toBeGreaterThanOrEqual(0);
    expect(neighbourName(road, 0)).not.toBe("");
    expect(neighbourName(road, 99)).toBe("");
    road.fighter = -5;
    expect(homeOf(road)).toBe(0);
  });
});
