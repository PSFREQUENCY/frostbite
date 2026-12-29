import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { advance } from "../src/rules/day.ts";
import { inHalls, inShops, onFurniture } from "../src/rules/furniture.ts";
import { spots } from "../src/rules/places.ts";
import { insideAt, rooms } from "../src/rules/rooms.ts";
import { venues } from "../src/rules/venues.ts";
import { whole, type KitName } from "../src/view/kit/kit.ts";
import { hallPlans } from "../src/view/insider-plans.ts";
import { furniture } from "../src/view/shop-furniture.ts";
import { shopPlans } from "../src/view/shop-plans.ts";
import { furnish } from "../src/view/venue-kits.ts";
import { started } from "./support/replay.ts";

// Small or hung things feet may brush past, which need no place in the rules.
const slight: readonly string[] = [
  "chandelier",
  "deskchair",
  "guitar",
  "knot",
  "lantern",
  "menuboard",
  "mirrorwall",
  "picture",
  "rods",
  "rug",
  "skatefloor",
  "toolwall",
  "tv",
];

describe("what stands on the floors", () => {
  it("is in the rules wherever the picture has it, in the shops, the lofts and the landmarks", () => {
    for (const room of rooms)
      for (const [name, u, w, , , y = 0] of furniture[room.kind] ?? []) {
        if (slight.includes(name) || y > 0.5) continue;
        const at = insideAt(room, Math.round(u * 100), Math.round(w * 100));
        const near = [0, -25, 25].some((off) =>
          [0, -25, 25, 45].some((out) =>
            onFurniture(at.x + off, at.z + (room.north ? -out : out)),
          ),
        );
        expect(near, `${room.kind}: ${name}`).toBe(true);
      }
    for (const venue of venues) {
      const middle = new Vector3();
      furnish(venue.kind, (a, b, y) => [a, y, b], {
        add: () => ({ index: 0, key: "" }),
        build: () => {
          throw new Error("nothing to build");
        },
        model(name: KitName, [x, y, z], turn = 0, _paint, size = 1) {
          if (slight.includes(name) || y > 0.5) return;
          const shape = whole(name);
          shape.computeBoundingBox();
          shape.boundingBox
            ?.getCenter(middle)
            .multiplyScalar(size)
            .applyMatrix4(new Matrix4().makeRotationY(turn));
          // The front row's middle seat is the one the hero takes.
          if (venue.kind === "cinema" && x === 0 && z === -6) return;
          expect(
            onFurniture(
              venue.middle.x + venue.out * (x + middle.x) * 100,
              venue.middle.z + venue.out * (z + middle.z) * 100,
            ),
            `${venue.kind}: ${name}`,
          ).toBe(true);
        },
        paint: () => undefined,
      });
    }
    expect(Object.keys(inShops)).toHaveLength(Object.keys(furniture).length);
    expect(inHalls.store).toBeUndefined();
  });

  it("stands clear of every place where something is done, and of the people inside", () => {
    for (const { floor = 0, id, x, z } of spots)
      if (floor === 0) expect(onFurniture(x, z), id).toBe(false);
    for (const { doing, x, z } of [...shopPlans, ...hallPlans])
      if (doing === "line")
        expect(onFurniture(x * 100, z * 100), doing).toBe(false);
  });

  it("stops a hero walking at a counter, and lets out one the story put among it", () => {
    const shop = rooms.find(({ kind }) => kind === "bodega");
    if (shop === undefined) throw new Error("no bodega");
    const dir = shop.north ? 4 : 12;
    const day = { ...started(1, 7, 1), dir, ...shop.counter };
    const back = shop.north ? shop.room.z1 : shop.room.z0;
    const there = advance(day, day.tick + 100);
    expect(Math.abs(there.z - back)).toBeGreaterThan(200);
    const inside = insideAt(shop, 560, 160);
    expect(onFurniture(inside.x, inside.z)).toBe(true);
    const out = advance({ ...day, ...inside, dir: (dir + 8) % 16 }, 40);
    expect(onFurniture(out.x, out.z)).toBe(false);
    expect(onFurniture(18_000, 18_000)).toBe(false);
  });
});
