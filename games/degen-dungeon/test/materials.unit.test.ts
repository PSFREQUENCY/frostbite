import {
  MeshStandardMaterial,
  ShaderLib,
  type WebGLProgramParametersWithUniforms,
} from "three";
import { describe, expect, it } from "vitest";

import { earthSkin } from "../src/view/earth.ts";
import { earthen } from "../src/view/ground/earth.ts";
import { buildPark } from "../src/view/ground/grass.ts";
import { buildPavements, buildRoads } from "../src/view/ground/ground.ts";
import { buildSea } from "../src/view/ground/sea.ts";
import { createSkin } from "../src/view/heroes/skin.ts";
import { kitMaterial } from "../src/view/kit/material.ts";
import { matte } from "../src/view/kit/matte.ts";
import {
  bagShape,
  flameSkin,
  haloSkin,
  paperSkin,
} from "../src/view/sky-lantern.ts";

// Hands a material the library's own shader, as the renderer does, and gives back what the material made of it.
const compiled = (material: MeshStandardMaterial) => {
  const { fragmentShader, uniforms, vertexShader } = ShaderLib.physical;
  const shader = { fragmentShader, uniforms: { ...uniforms }, vertexShader };
  material.onBeforeCompile(
    shader as unknown as WebGLProgramParametersWithUniforms,
    undefined as never,
  );
  return shader;
};
const looksOf = (root: {
  traverse(each: (part: object) => void): void;
}): MeshStandardMaterial[] => {
  const found = new Set<MeshStandardMaterial>();
  root.traverse((part) => {
    if ("material" in part && part.material instanceof MeshStandardMaterial)
      found.add(part.material);
  });
  return [...found];
};

describe("the surfaces drawn by their own shaders", () => {
  it("each change the library's shader where they mean to, under a name of their own", () => {
    const park = buildPark({
      pond: [0, 0, 6],
      round: true,
      size: 20,
      trees: 3,
      x: 0,
      z: 0,
    });
    const surfaces: MeshStandardMaterial[] = [
      ...looksOf(park),
      ...looksOf(buildRoads()),
      ...looksOf(buildPavements()),
      ...looksOf(buildSea()),
      ...(["dust", "hill", "path", "rock"] as const).map((kind) =>
        earthen(kind),
      ),
      createSkin({ edge: "#ffffff", fuzz: 0.1 }).material,
      kitMaterial(),
      kitMaterial({ glass: true }),
      matte({ color: "#ff0000" }),
    ];
    const plain = new MeshStandardMaterial().customProgramCacheKey();
    const { fragmentShader, vertexShader } = ShaderLib.physical;
    let worked = 0;
    for (const material of surfaces) {
      const shader = compiled(material);
      if (
        shader.fragmentShader === fragmentShader &&
        shader.vertexShader === vertexShader
      )
        continue;
      worked += 1;
      expect(material.customProgramCacheKey(), material.name).not.toBe(plain);
      // Nothing it was to put in was left out for want of a place to put it.
      expect(shader.fragmentShader).not.toContain("undefined");
      expect(shader.vertexShader).not.toContain("undefined");
    }
    expect(worked).toBeGreaterThan(9);
  });

  it("make a lantern of paper, flame and light in the air, and an earth with day and night on it", () => {
    for (const skin of [paperSkin(), flameSkin(), haloSkin()])
      expect(skin.uniforms.uTime).toBeDefined();
    const bag = bagShape(8, 5);
    bag.computeBoundingBox();
    expect(bag.boundingBox?.max.y).toBeCloseTo(1);
    expect(earthSkin().uniforms.uSun).toBeDefined();
  });
});
