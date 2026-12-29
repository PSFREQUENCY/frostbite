import { DoubleSide, MeshStandardMaterial } from "three";

import { skins } from "../glass.ts";
import { placeOut, scanCode } from "./scan.ts";

// A hillside's ground: by its corners' colours (`vertexColors`) grass, scrub, dry earth, sand and rock, worked over up close with blades, pebbles
// and grit, stone showing in layers where it is steep; or without them the trodden earth of a path.
// Or, with no life in it: the grey dust of the moon, or a cave's rock.
export type Earth = "dust" | "hill" | "path" | "rock";
const colours: Readonly<Record<Earth, string>> = {
  dust: "#a2a4ac",
  hill: "#ffffff",
  path: "#a98a5d",
  rock: "#6d5f86",
};
export function earthen(kind: Earth = "path"): MeshStandardMaterial {
  const coloured = kind === "hill";
  const bare = kind === "dust" || kind === "rock";
  const material = new MeshStandardMaterial({
    color: colours[kind],
    envMap: skins().sky,
    envMapIntensity: 0.25,
    roughness: 0.97,
    side: DoubleSide,
    vertexColors: coloured,
  });
  material.name = "earth";
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vScan;\nvarying vec3 vScanWay;",
      )
      .replace("#include <project_vertex>", placeOut);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${scanCode}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec2 at = ${kind === "rock" ? "vScan.xz + vec2(vScan.y * 0.9, vScan.y * 1.3)" : "vScan.xz"};
float steep = 1.0 - clamp(vScanWay.y, 0.0, 1.0);
float grit = scanNoise(at * 21.0) * 0.5 + scanNoise(at * 47.0) * 0.5;
float clod = scanNoise(at * 3.1) * 0.6 + scanNoise(at * 8.0) * 0.4;
float patch_ = scanNoise(at * 0.35) * 0.6 + scanNoise(at * 1.1) * 0.4;
float green = ${bare ? "0.0" : "clamp((diffuseColor.g - diffuseColor.r) * 9.0 + 0.4, 0.0, 1.0)"};
vec3 base = diffuseColor.rgb;
diffuseColor.rgb = base * (0.55 + 0.55 * clod + 0.28 * grit);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.125, 0.07) * (0.7 + 0.6 * grit), 0.4 * smoothstep(0.6, 0.8, patch_) * green);
diffuseColor.rgb *= mix(vec3(1.0), vec3(0.78, 1.0, 0.6) * (0.6 + 0.8 * scanNoise(at * vec2(60.0, 14.0))), green * 0.7);
float bed = scanNoise(vec2(vScan.y * 5.0 + clod * 1.5, at.y * 0.4));
float bare = ${bare ? "0.0" : "smoothstep(0.26, 0.42, steep + (clod - 0.5) * 0.12)"};
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.17, 0.14) * (0.55 + 0.7 * bed + 0.3 * grit), bare);
float pebble = ${bare ? "0.0" : "1.0"} * smoothstep(0.86, 0.9, scanNoise(at * 9.0 + 4.0));
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.3, 0.26) * (0.7 + 0.5 * grit), pebble * 0.7);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
vec2 lump = vec2(scanNoise(at * 3.1 + 0.2) - clod, scanNoise(at * 3.1 - 0.2) - clod) * 0.5 + vec2(grit - 0.5, scanNoise(at.yx * 21.0) - 0.5) * 0.42;
normal = normalize(normal + (viewMatrix * vec4(lump.x, 0.0, lump.y, 0.0)).xyz * (0.7 + bare));`,
      );
  };
  material.customProgramCacheKey = () => `earth-${kind}`;
  return material;
}
