import { InstancedMesh, Scene } from "three";
import { describe, expect, it } from "vitest";

import { createFarPeople } from "../src/view/far-people.ts";
import { folk } from "../src/view/folk.ts";
import { slow } from "./support/slow.ts";

describe("the people at the places, further off", () => {
  it(
    "draws nobody until somebody is in sight, then the nearest of each kind, the talker talking and the frozen still",
    () => {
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
      // One kind of the city's folk is made a frame, so it takes as many frames as there are kinds for all to be there.
      for (let k = 0; k < folk.length; k += 1)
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
      // Rosa's place is Rosa's: those at it are of her own kind.
      const hers = scene.getObjectByName(
        `company-${String(folk.indexOf("rosa"))}`,
      );
      expect(
        hers instanceof InstancedMesh ? hers.count : 0,
      ).toBeGreaterThanOrEqual(2);
    },
    slow,
  );
});
