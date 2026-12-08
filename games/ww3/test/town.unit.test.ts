import { describe, expect, it } from "vitest";

import { createLook } from "../src/app-look.ts";
import { arrowTo, createRoute, nearest } from "../src/app-route.ts";
import { homes } from "../src/rules/fighter-types.ts";
import { clear, routeTo } from "../src/world/paths.ts";
import { rooms, spotAt } from "../src/world/street.ts";
import {
  court,
  courts,
  districtAt,
  doorAt,
  frontOf,
  fronts,
  nearestDoor,
  plaza,
  slotsOf,
  walkable,
} from "../src/world/town-map.ts";
import {
  aroundDoor,
  arrive,
  boardSpeed,
  createWalker,
  facing,
  inside,
  north,
  outside,
  riding,
  walk,
  walkSpeed,
  walkTo,
} from "../src/world/walker.ts";

// The town as a map: six districts round the spire with a start pad for every hometown, three parks, the stores, the gyms and the
// shuttle; where a walker can go (and slides along the edges where they cannot); the way across town between any two doors; and the
// tap-to-walk that rides it.

const right = 0;
const up = 2;
const down = 6;

describe("the town map", () => {
  it("has a start pad for every hometown, five stores, four gyms, three parks and the shuttle, each with its own door", () => {
    const count = (kind: string): number =>
      fronts.filter((front) => front.kind === kind).length;
    expect(count("home")).toBe(homes.length);
    expect(count("store")).toBe(5);
    expect(count("gym")).toBe(4);
    expect(count("park")).toBe(3);
    expect(count("shuttle")).toBe(1);
    homes.forEach((_, which) =>
      expect(frontOf("home", which)).toBeGreaterThanOrEqual(0),
    );
    expect(frontOf("gym", 9)).toBe(-1);
    fronts.forEach((front, at) => {
      expect(front.slot).toBeLessThan(slotsOf(front.court).length);
      const [x, z] = doorAt(at);
      expect(walkable(x, z)).toBe(true);
      expect(spotAt("town", x, z)).toEqual({ at, kind: "front" });
      expect(nearestDoor(x, z)).toBe(at);
      expect(districtAt(x, z)).toBe(courts[front.court]);
    });
  });

  it("lets a walker onto the plaza, the ring, the avenues and the courts, but not into the spire or out over the land", () => {
    expect(walkable(0, 0)).toBe(false);
    expect(walkable(0, -plaza.ring)).toBe(true);
    expect(walkable(0, -40)).toBe(true);
    expect(walkable(10, -40)).toBe(false);
    expect(walkable(0, -court.far)).toBe(true);
    expect(walkable(80, 80)).toBe(false);
    expect(districtAt(0, 0)).toBeNull();
  });

  it("finds a way between any two doors, in straight steps a walker can take", () => {
    for (const from of [0, 7, 13, 20]) {
      const start = doorAt(from);
      fronts.forEach((_, to) => {
        const way = routeTo(start, to);
        expect(way.points.at(-1)).toEqual(doorAt(to));
        let here = start;
        for (const point of way.points) {
          expect(clear(here, point)).toBe(true);
          here = point;
        }
        expect(way.length).toBeLessThan(200);
      });
    }
    expect(routeTo(doorAt(1), 2).points).toHaveLength(1);
  });
});

describe("walking the town", () => {
  it("walks north on up and east on right, slides along the edges, and rides the board faster", () => {
    const walker = createWalker();
    outside(walker, frontOf("park", 0));
    const { x, z } = walker;
    walk(walker, up, 0.2);
    expect(walker.z).toBeCloseTo(z - walkSpeed * 0.2);
    walk(walker, right, 0.2);
    expect(walker.x).toBeCloseTo(x + walkSpeed * 0.2);
    walk(walker, 8, 0.2);
    expect(walker.moving).toBe(false);
    walker.board = true;
    const before = walker.x;
    walk(walker, right, 0.2);
    expect(walker.x - before).toBeCloseTo(boardSpeed * 0.2);
    for (let frame = 0; frame < 200; frame += 1) walk(walker, right, 0.25);
    expect(walkable(walker.x, walker.z)).toBe(true);
    walker.x = 0.5;
    walker.z = 6;
    for (let frame = 0; frame < 30; frame += 1) walk(walker, up + 1, 0.25);
    expect(Math.hypot(walker.x, walker.z)).toBeGreaterThanOrEqual(plaza.spire);
  });

  it("keeps the walker inside a room's walls, and puts them outside a door facing away from it", () => {
    const walker = createWalker();
    inside(walker, "store", 3);
    expect(walker.where).toBe("store");
    expect(walker.store).toBe(3);
    for (let frame = 0; frame < 40; frame += 1) walk(walker, up + 1, 1);
    expect(walker.z).toBe(rooms.store.minZ);
    expect(walker.x).toBe(rooms.store.minX);
    inside(walker, "home");
    for (let frame = 0; frame < 40; frame += 1) walk(walker, down, 1);
    expect(walker.z).toBe(rooms.home.maxZ);
    outside(walker, 4);
    expect(walker.where).toBe("town");
    const [ax, az] = aroundDoor(4, -1.2);
    expect(walker.x).toBeCloseTo(ax);
    expect(walker.z).toBeCloseTo(az);
    expect(spotAt("town", walker.x, walker.z)).toEqual({
      at: 4,
      kind: "front",
    });
  });

  it("rides a route door to door on the board, stays on it after, and walks indoors", () => {
    const walker = createWalker();
    outside(walker, frontOf("home", 0));
    const route = createRoute();
    expect(route.step(walker, 0.1)).toBe(false);
    route.to(walker, frontOf("gym", 3));
    expect(route.going()).toBe(true);
    expect(walker.board).toBe(true);
    let frames = 0;
    while (route.step(walker, 0.1) && frames < 2_000) frames += 1;
    expect(riding(walker)).toBe(true);
    const [x, z] = doorAt(frontOf("gym", 3));
    expect(Math.hypot(walker.x - x, walker.z - z)).toBeLessThan(0.5);
    expect(walkTo(walker, x, z, 0.1)).toBe(true);
    route.to(walker, frontOf("park", 2));
    route.stop();
    expect(route.going()).toBe(false);
    inside(walker, "home");
    expect(riding(walker)).toBe(false);
    outside(walker, frontOf("gym", 3));
    expect(riding(walker)).toBe(true);
    const [px, pz] = doorAt(frontOf("park", 2));
    expect(walkTo(walker, px, pz, 0.1)).toBe(false);
  });

  it("points the way north up, and picks the shortest walk among the places to go", () => {
    expect(arrowTo(0, 0, [0, -5])).toBe("↑");
    expect(arrowTo(0, 0, [5, 0])).toBe("→");
    expect(arrowTo(0, 0, [-5, 5])).toBe("↙");
    const park = frontOf("park", 0);
    const [x, z] = doorAt(park);
    const best = nearest(x, z, [frontOf("gym", 0), park, frontOf("store", 0)]);
    expect(best.at).toBe(park);
  });
});

describe("the camera behind the walker", () => {
  it("walks the stick the camera's way, and swings round behind the walker as they go, jumping behind them out of a door", () => {
    const walker = createWalker();
    arrive(walker, "town", 0, 30, 0);
    // Looking east, up walks east.
    walk(walker, 2, 0.1, 0);
    expect(walker.x).toBeGreaterThan(0);
    expect(Math.abs(walker.z - 30)).toBeLessThan(0.001);
    const view = createLook();
    view.follow(walker, 0.1);
    expect(view.now()).toBeCloseTo(facing(walker.yaw));
    // Turning north, the camera follows on a slower spring than the body.
    walk(walker, 2, 0.1, north);
    view.follow(walker, 0.1);
    const part = view.now();
    expect(part).toBeLessThan(0);
    expect(part).toBeGreaterThan(north);
    for (let frame = 0; frame < 120; frame += 1) {
      walk(walker, 2, 0.05, north);
      view.follow(walker, 0.05);
    }
    expect(view.now()).toBeCloseTo(north, 2);
    walker.where = "store";
    view.follow(walker, 0.1);
    expect(view.now()).toBe(north);
    view.reset();
    expect(view.now()).toBe(north);
  });
});
