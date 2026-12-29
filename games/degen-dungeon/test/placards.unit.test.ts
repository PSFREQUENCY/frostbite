import { InstancedMesh, Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { halfAt, highAt, keepInCave } from "../src/view/cave-shell.ts";
import { buildPlacards, holdsSign } from "../src/view/placards.ts";

describe("the placards of a loud crowd", () => {
  it("are held by two in three, on staves with their words, change for a parade, and are gone when it is quiet", () => {
    const cards = buildPlacards();
    // Whoever holds one: a hand up by their head and one at their chest, before them.
    const holder = {
      hand: (side: "L" | "R", out: Vector3) =>
        side === "R" ? out.set(3, 1.8, 4.3) : out.set(3.05, 1.3, 4.25),
    };
    const held = (down: number, low = false): number => {
      for (let k = 0; k < 90; k += 1) cards.put(k, holder, 1, down, low);
      cards.settle();
      const staves = cards.root.children[0];
      return staves instanceof InstancedMesh ? staves.count : 0;
    };
    const upright = (): number => {
      const matrix = new Matrix4();
      const staves = cards.root.children[0];
      if (staves instanceof InstancedMesh) staves.getMatrixAt(0, matrix);
      return new Vector3(0, 1, 0).transformDirection(matrix).y;
    };
    expect([held(0), upright() > 0.95]).toEqual([60, true]);
    // Hanging from one hand it is upright, and flat on the ground with whoever has fallen.
    expect([held(0, true), upright()]).toEqual([60, 1]);
    expect([held(1), upright() < 0.1]).toEqual([60, true]);
    expect([holdsSign(1), holdsSign(2)]).toEqual([true, false]);
    // Never more of one saying than there are cards for.
    for (let k = 0; k < 900; k += 1) cards.put(k, holder, 0, 0);
    cards.settle();
    const looks = () =>
      cards.root.children
        .slice(1)
        .map((mesh) =>
          mesh instanceof InstancedMesh ? mesh.material : undefined,
        );
    for (const mesh of cards.root.children.slice(1))
      expect(mesh instanceof InstancedMesh && mesh.count <= 32).toBe(true);
    cards.show(true, false);
    const riot = looks();
    cards.show(true, true);
    expect(looks()).not.toEqual(riot);
    cards.show(false, false);
    expect(cards.root.visible).toBe(false);
  });
});

describe("the camera underground", () => {
  it("stays in the hollow of the rock, and anywhere else is left alone", () => {
    const deep = new Vector3(1_270, 40, 90);
    keepInCave(deep);
    expect(Math.abs(deep.z - 60)).toBeLessThan(halfAt(1_270));
    expect(deep.y).toBeLessThan(highAt(1_270));
    for (const [x, z] of [
      [100, 60],
      [1_900, 60],
      [1_270, 300],
    ] as const) {
      const street = new Vector3(x, 40, z);
      keepInCave(street);
      expect(street.toArray()).toEqual([x, 40, z]);
    }
  });
});
