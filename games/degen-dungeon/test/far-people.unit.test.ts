import { InstancedMesh, Scene } from "three";
import { describe, expect, it } from "vitest";

import { createFarPeople } from "../src/view/far-people.ts";

describe("the people at the places, further off", () => {
  it("draws nobody until somebody is in sight, then the nearest of each kind, the talker talking and the frozen still", () => {
    const scene = new Scene();
    const draw = createFarPeople(scene);
    draw([], 1);
    expect(scene.children).toHaveLength(0);
    const one = {
      gap: 30,
      id: "rosa",
      still: false,
      talking: true,
      turn: 0,
      x: 1,
      y: 0,
      z: 2,
    };
    draw(
      [
        one,
        { ...one, gap: 40, still: true },
        { ...one, gap: 50, id: "faucet", talking: false },
      ],
      2,
    );
    const meshes: InstancedMesh[] = [];
    scene.traverse((part) => {
      if (part instanceof InstancedMesh && part.name !== "crowd-feet")
        meshes.push(part);
    });
    expect(meshes.reduce((sum, mesh) => sum + mesh.count, 0)).toBe(3);
    // Rosa's place is Rosa's: both of hers are the fourth kind.
    expect(meshes[3]?.count).toBe(2);
  });
});
