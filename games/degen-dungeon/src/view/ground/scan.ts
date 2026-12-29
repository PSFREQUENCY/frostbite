import { MeshStandardMaterial, RepeatWrapping, type Texture } from "three";

import { skins } from "../glass.ts";
import { pictureOf } from "../people/body/people.ts";
import scans from "./data/scans.json" with { type: "json" };

// Real surfaces, scanned (Poly Haven's, `assets/`): asphalt, concrete paving, floorboards and plaster. Each has a picture of how it looks
// and one of its relief, laid over things by where they are in the world, so anything can wear them, whatever its shape.
export type Surface = keyof typeof scans;
interface Scan {
  readonly look: Texture | null;
  readonly relief: Texture | null;
}
const read = new Map<Surface, Scan>();
export function scanOf(name: Surface): Scan {
  const known = read.get(name);
  if (known !== undefined) return known;
  const wrap = (data: string, colour: boolean): Texture | null => {
    const picture = pictureOf(data, colour);
    if (picture === null) return null;
    picture.wrapS = RepeatWrapping;
    picture.wrapT = RepeatWrapping;
    return picture;
  };
  const scan = {
    look: wrap(scans[name].look, true),
    relief: wrap(scans[name].relief, false),
  };
  read.set(name, scan);
  return scan;
}

// What the shaders share: a place in the world, and turning a surface's relief to the way it faces.
export const placeOut = `
#include <project_vertex>
vec4 scanPlace = vec4(transformed, 1.0);
vec3 scanFace = objectNormal;
#ifdef USE_INSTANCING
scanPlace = instanceMatrix * scanPlace;
scanFace = mat3(instanceMatrix) * scanFace;
#endif
vScan = (modelMatrix * scanPlace).xyz;
vScanWay = normalize(mat3(modelMatrix) * scanFace);
`;
export const scanCode = `
varying vec3 vScan;
varying vec3 vScanWay;
float scanHash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }
float scanNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(scanHash(i), scanHash(i + vec2(1.0, 0.0)), f.x), mix(scanHash(i + vec2(0.0, 1.0)), scanHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Turns the relief read at a place into which way the surface faces there, in the camera's space.
vec3 scanTurn(vec3 relief, vec3 way, vec3 along, vec3 down, float deep) {
  vec2 lean = (relief.xy * 2.0 - 1.0) * deep;
  return normalize((viewMatrix * vec4(way + along * lean.x - down * lean.y, 0.0)).xyz);
}
`;

export interface ScanLook {
  // How many metres of the world the picture covers.
  readonly across?: number;
  readonly colour?: string;
  readonly deep?: number;
  // Whether each instance's own colour goes over it.
  readonly painted?: boolean;
}
// How much brighter each picture is made, so a colour laid over it stays that colour.
const gains: Readonly<Record<Surface, number>> = {
  asphalt: 2,
  boards: 1.9,
  concrete: 2.6,
  plaster: 1.95,
};
export function scanned(
  name: Surface,
  { across = 2, colour = "#ffffff", deep = 1 }: ScanLook = {},
): MeshStandardMaterial {
  const { look, relief } = scanOf(name);
  const material = new MeshStandardMaterial({
    color: colour,
    envMap: skins().sky,
    envMapIntensity: 0.4,
    roughness: 0.8,
  });
  material.name = `scan-${name}`;
  if (look === null || relief === null) return material;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uLook = { value: look };
    shader.uniforms.uRelief = { value: relief };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vScan;\nvarying vec3 vScanWay;",
      )
      .replace("#include <project_vertex>", placeOut);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform sampler2D uLook;\nuniform sampler2D uRelief;\n${scanCode}`,
      )
      .replace(
        "#include <map_fragment>",
        `vec3 scanSide = abs(vScanWay);
vec3 scanAlong = scanSide.x > scanSide.y && scanSide.x > scanSide.z ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
vec3 scanDown = scanSide.y > scanSide.x && scanSide.y > scanSide.z ? vec3(0.0, 0.0, 1.0) : vec3(0.0, -1.0, 0.0);
vec2 scanUv = vec2(dot(vScan, scanAlong), dot(vScan, scanDown)) / ${across.toFixed(3)};
vec3 scanRelief = texture2D(uRelief, scanUv).rgb;
diffuseColor.rgb *= mix(vec3(${(1 / gains[name]).toFixed(3)}), texture2D(uLook, scanUv).rgb, ${name === "plaster" ? "0.35" : "1.0"}) * ${gains[name].toFixed(2)} * (0.9 + 0.2 * scanNoise(scanUv * 0.7));`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = clamp(scanRelief.b, 0.08, 1.0);",
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>\nnormal = scanTurn(scanRelief, normalize(vScanWay), scanAlong, scanDown, ${deep.toFixed(2)}) * faceDirection;`,
      );
  };
  material.customProgramCacheKey = () =>
    `scan-${name}-${String(across)}-${String(deep)}`;
  return material;
}
