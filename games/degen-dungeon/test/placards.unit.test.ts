import { InstancedMesh, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { halfAt, highAt, keepInCave } from "../src/view/cave-shell.ts";
import { buildPlacards } from "../src/view/placards.ts";

describe("the placards of a loud crowd", () => {
  it("are held by two in three, on staves with their words, change for a parade, and are gone when it is quiet", () => {
    const cards = buildPlacards();
    const at = { lift: 0, x: 3, z: 4 };
    const held = (tip: Quaternion | null): number => {
      for (let k = 0; k < 90; k += 1) cards.put(k, at, tip, 0.5, 1, 2);
      cards.settle();
      const staves = cards.root.children[0];
      return staves instanceof InstancedMesh ? staves.count : 0;
    };
    expect(held(null)).toBe(60);
    expect(held(new Quaternion())).toBe(60);
    // Never more of one saying than there are cards for.
    for (let k = 0; k < 900; k += 1) cards.put(k, at, null, 0, 0, 0);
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
