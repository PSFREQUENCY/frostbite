import { Color, MeshStandardMaterial, type Skeleton, SkinnedMesh } from "three";

import { type CreatureName, furOf } from "./shape.ts";
import type { SkinLook } from "./skin.ts";

// Fur, grown in shells: the furry part of the skin again, a little further out each time and cut to strands that thin as they rise, laid
// over the way fur lies (down and back). The shells ride the same bones, so it all moves as one. Where the coat was sculpted long or short
// (`art/heroes/cast.py`) the strands are, and only the triangles with fur on them are drawn again.
export const shells = 6;
// Strands to a metre of a hero as sculpted.
const density = 210;

function shellMaterial(look: SkinLook, layer: number): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    metalness: 0,
    roughness: 0.95,
    vertexColors: true,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uEdge: { value: new Color(look.edge) },
      uLayer: { value: layer },
      uLong: { value: look.fur ?? 0 },
    });
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float fur;\nuniform float uLayer;\nuniform float uLong;\nvarying float vFur;\nvarying vec3 vRoot;",
      )
      .replace(
        "#include <begin_vertex>",
        `vFur = fur;
        vRoot = position;
        vec3 transformed = position + (normal * uLayer + vec3(0.0, -0.75, -0.3) * uLayer * uLayer) * uLong * fur;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uLayer;\nuniform vec3 uEdge;\nvarying float vFur;\nvarying vec3 vRoot;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 strand = vRoot * ${density.toFixed(1)};
        vec3 cell = floor(strand);
        float seed = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vec3 off = fract(strand) - 0.5;
        if (vFur < 0.08 || seed < uLayer * 0.8 || dot(off, off) > 0.30 * (1.0 - uLayer * 0.72)) discard;
        diffuseColor.rgb *= mix(0.66, 1.16, uLayer) * (0.9 + 0.2 * seed);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float away = 1.0 - abs(dot(normalize(normal), normalize(vViewPosition)));
        totalEmissiveRadiance += (diffuseColor.rgb * 0.35 + uEdge * 0.12) * away * away;`,
      );
  };
  material.customProgramCacheKey = () => "hero-fur";
  return material;
}

const made = new Map<string, MeshStandardMaterial>();
export function furShells(
  name: CreatureName,
  look: SkinLook,
  skeleton: Skeleton,
): readonly SkinnedMesh[] {
  const shape = look.fur === undefined ? null : furOf(name);
  if (shape === null) return [];
  return Array.from({ length: shells }, (_, k) => {
    const key = `${name}-${String(k)}`;
    const material = made.get(key) ?? shellMaterial(look, (k + 1) / shells);
    made.set(key, material);
    const shell = new SkinnedMesh(shape, material);
    shell.name = `fur-${String(k)}`;
    shell.frustumCulled = false;
    shell.bind(skeleton);
    return shell;
  });
}
