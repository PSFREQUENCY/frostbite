import { Mesh, MeshStandardMaterial, PlaneGeometry } from "three";

import { airport, causeway } from "../../rules/airport.ts";
import { island } from "../../rules/constants.ts";
import { bridge, haus, isletRadius } from "../../rules/haus.ts";
import { halfLong, halfWide, peak } from "../../rules/mountain.ts";
import { skins } from "../glass.ts";
import { shaderTime } from "../models/shaders.ts";
import { placeOut, scanCode } from "./scan.ts";

// The sea round Nakasato: swells and ripples running across each other, clear and turquoise over the shallows and deep blue further out, the
// sky given back more the flatter it is looked along, foam worn along every quay and beach, and rings and spray round whoever is
// swimming (`rules/swim.ts`). Its surface lies at `surface` metres; the streets' edge is a quay above it.
export const surface = -0.6;
// Where the hero is in it (metres), and how hard they are swimming: 0 out of it, 0.35 treading, 1 going.
export const swimmer = { value: { x: 0, y: 0, z: 0 } };

const m = (centimetres: number): string => (centimetres / 100).toFixed(2);
const box = (one: {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}): string =>
  `seaBox(p, vec4(${m(one.x0)}, ${m(one.z0)}, ${m(one.x1)}, ${m(one.z1)}))`;
// How far a place is from the nearest land.
const shores = `
float seaBox(vec2 p, vec4 b) {
  vec2 d = max(b.xy - p, p - b.zw);
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}
float seaShore(vec2 p) {
  float near = ${box({ x0: 0, x1: island, z0: 0, z1: island })};
  near = min(near, ${box(airport)});
  near = min(near, ${box({ ...causeway, x0: island })} + 0.4);
  near = min(near, ${box(bridge)} + 0.4);
  near = min(near, length(p - vec2(${m(haus.x)}, ${m(haus.z)})) - ${m(isletRadius)});
  vec2 hill = (p - vec2(${m(peak.x)}, ${m(peak.z)})) / vec2(${m(halfWide)}, ${m(halfLong)});
  return min(near, (length(hill) - 1.01) * ${m(halfLong)});
}
float seaSwell(vec2 p, float t) {
  float h = scanNoise(p * 0.16 + vec2(t * 0.22, t * 0.1)) * 1.1;
  h += scanNoise(p * 0.55 + vec2(-t * 0.35, t * 0.28)) * 0.42;
  h += scanNoise(p * 1.7 + vec2(t * 0.6, -t * 0.5)) * 0.15;
  h += scanNoise(p * 4.6 + vec2(-t * 0.9, t * 1.1)) * 0.05;
  return h;
}`;

export function buildSea(): Mesh {
  const material = new MeshStandardMaterial({
    color: "#ffffff",
    envMap: skins().sky,
    envMapIntensity: 1.15,
    metalness: 0,
    roughness: 0.06,
  });
  material.name = "sea";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shaderTime;
    shader.uniforms.uSwimmer = swimmer;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vScan;\nvarying vec3 vScanWay;",
      )
      .replace("#include <project_vertex>", placeOut);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uTime;\nuniform vec3 uSwimmer;\n${scanCode}\n${shores}`,
      )
      .replace(
        "#include <map_fragment>",
        `vec2 at = vScan.xz;
float far = length(cameraPosition - vScan);
float calm = 1.0 / (1.0 + far * 0.02);
float shore = seaShore(at);
float e = 0.12 + far * 0.004;
float h0 = seaSwell(at, uTime);
vec2 slope = vec2(seaSwell(at + vec2(e, 0.0), uTime) - h0, seaSwell(at + vec2(0.0, e), uTime) - h0) / e;
// Rings running out from the swimmer, and the water broken white round them.
vec2 off = at - uSwimmer.xy;
float gap = length(off);
float ring = sin(gap * 7.0 - uTime * 7.5) * exp(-gap * 0.55) * uSwimmer.z;
slope += normalize(off + 0.0001) * ring * 1.5;
vec3 seaUp = normalize(vec3(-slope.x * (0.16 + 0.5 * calm), 1.0, -slope.y * (0.16 + 0.5 * calm)));
float deep = smoothstep(0.0, 26.0, shore);
vec3 look = normalize(cameraPosition - vScan);
float flat_ = pow(1.0 - max(dot(look, seaUp), 0.0), 3.0);
vec3 shallow = mix(vec3(0.055, 0.36, 0.38), vec3(0.010, 0.105, 0.19), deep);
// The bed seen through the shallows, with light dancing on it.
float dance = abs(scanNoise(at * 1.3 + uTime * 0.35) - scanNoise(at * 1.3 - uTime * 0.3 + 7.0));
shallow += (1.0 - deep) * (1.0 - deep) * smoothstep(0.12, 0.0, dance) * vec3(0.05, 0.14, 0.12) * calm;
shallow += max(h0 - 0.95, 0.0) * vec3(0.03, 0.16, 0.17);
diffuseColor.rgb = mix(shallow, shallow * 0.35, flat_);
// Foam: worn along the shore, coming and going, a few white caps out at sea, and the swimmer's spray.
float lace = scanNoise(at * 2.6 + uTime * 0.25) * 0.6 + scanNoise(at * 7.0 - uTime * 0.3) * 0.4;
float reach = 0.9 + 0.7 * sin(uTime * 0.7 + scanNoise(at * 0.2) * 9.0);
float foam = smoothstep(0.42, 0.72, lace + (1.0 - smoothstep(0.0, reach, shore)) * 0.75 - 0.42) * (1.0 - smoothstep(reach, reach + 1.6, shore));
foam = max(foam, smoothstep(1.34, 1.5, h0 + lace * 0.2) * smoothstep(8.0, 30.0, shore) * 0.5);
foam = max(foam, uSwimmer.z * smoothstep(0.35, 0.7, lace + 0.55 * exp(-gap * 1.1) - 0.18) * exp(-gap * 1.25) * 1.5);
foam = clamp(foam, 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.93, 0.94), foam);`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = mix(0.05 + 0.12 * (1.0 - calm), 0.85, foam);",
      )
      .replace(
        "#include <normal_fragment_maps>",
        "normal = normalize((viewMatrix * vec4(seaUp, 0.0)).xyz);",
      );
  };
  material.customProgramCacheKey = () => "sea";
  const size = island / 100;
  const sea = new Mesh(new PlaneGeometry(size * 4, size * 4), material);
  sea.name = "sea";
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(size / 2, surface, size / 2);
  return sea;
}
