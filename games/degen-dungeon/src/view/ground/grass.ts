import {
  CircleGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
  Vector3,
} from "three";

import { skins } from "../glass.ts";
import { hash } from "../hash.ts";
import { many, type Placed } from "../kit/kit.ts";
import { shaderTime } from "../models/shaders.ts";
import { matte } from "../kit/matte.ts";
import { placeOut, scanCode } from "./scan.ts";

// The parks: mown grass with a nap to it, worn and clovered in patches, tufts of longer grass with daisies, broad trees, and a pond that
// ripples and gives back the sky.
const patched = (
  key: string,
  look: ConstructorParameters<typeof MeshStandardMaterial>[0],
  code: string,
  face: string,
): MeshStandardMaterial => {
  const material = new MeshStandardMaterial({ envMap: skins().sky, ...look });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = shaderTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vScan;\nvarying vec3 vScanWay;",
      )
      .replace("#include <project_vertex>", placeOut);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uTime;\n${scanCode}`,
      )
      .replace("#include <map_fragment>", code)
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>\n${face}`,
      );
  };
  material.customProgramCacheKey = () => key;
  return material;
};
let made: { grass: MeshStandardMaterial; water: MeshStandardMaterial } | null =
  null;
const looks = () =>
  (made ??= {
    grass: patched(
      "grass",
      { envMapIntensity: 0.25, roughness: 0.95 },
      `vec2 at = vScan.xz;
float blade = scanNoise(at * vec2(38.0, 9.0)) * 0.5 + scanNoise(at.yx * vec2(31.0, 11.0)) * 0.5;
float large = scanNoise(at * 0.28) * 0.6 + scanNoise(at * 1.3) * 0.4;
float mown = step(0.5, fract(at.x / 3.2)) * 0.05;
vec3 lawn = mix(vec3(0.060, 0.135, 0.026), vec3(0.150, 0.260, 0.055), blade);
lawn *= 0.72 + 0.5 * large + mown;
lawn = mix(lawn, vec3(0.19, 0.17, 0.07), 0.35 * smoothstep(0.66, 0.85, scanNoise(at * 0.6 + 9.0)));
diffuseColor.rgb = lawn;`,
      "normal = normalize(normal + vec3(blade - 0.5, 0.0, scanNoise(at * 30.0) - 0.5) * 0.35);",
    ),
    water: patched(
      "pond",
      {
        color: "#2f6470",
        envMapIntensity: 1.3,
        metalness: 0.35,
        roughness: 0.07,
      },
      "vec2 at = vScan.xz;\ndiffuseColor.rgb *= 0.7 + 0.5 * scanNoise(at * 0.7);",
      `vec2 wave = vec2(scanNoise(at * 2.2 + uTime * 0.5) - 0.5, scanNoise(at * 2.6 - uTime * 0.4) - 0.5);
normal = normalize(normal + (viewMatrix * vec4(wave.x, 0.0, wave.y, 0.0)).xyz * 0.22);`,
    ),
  });

const flat = (shape: PlaneGeometry | CircleGeometry) =>
  shape.rotateX(-Math.PI / 2);
export interface Park {
  readonly pond?: readonly [x: number, z: number, across: number];
  // A round green, or a square one.
  readonly round: boolean;
  readonly size: number;
  readonly trees: number;
  readonly x: number;
  readonly z: number;
}
export function buildPark({ pond, round, size, trees, x, z }: Park): Group {
  const root = new Group();
  root.name = "lawn";
  const lawn = new Mesh(
    flat(
      round ? new CircleGeometry(size / 2, 64) : new PlaneGeometry(size, size),
    ),
    looks().grass,
  );
  lawn.position.set(x, 0.03, z);
  root.add(lawn);
  const free = (px: number, pz: number, room: number): boolean =>
    pond === undefined ||
    Math.hypot(px - x - pond[0], pz - z - pond[1]) > pond[2] / 2 + room;
  if (pond !== undefined) {
    const water = new Mesh(
      flat(new CircleGeometry(pond[2] / 2, 48)),
      looks().water,
    );
    water.position.set(x + pond[0], 0.07, z + pond[1]);
    const rim = new Mesh(
      new TorusGeometry(pond[2] / 2, 0.22, 10, 56),
      matte({ color: "#8f8b82", roughness: 0.9 }),
    );
    rim.rotation.x = Math.PI / 2;
    rim.scale.z = 0.5;
    rim.position.copy(water.position);
    root.add(water, rim);
  }
  const spot = (k: number, salt: number, reach: number) => {
    const way = k * 2.399_963;
    const out = Math.sqrt((k + 0.5) / salt) * (size / 2) * reach;
    return [x + Math.sin(way) * out, z + Math.cos(way) * out] as const;
  };
  const tall: Placed[] = Array.from({ length: trees }, (_, k) => {
    const way = (k / trees) * Math.PI * 2 + hash(k, size, 2) * 0.4;
    const out = size * (0.3 + hash(k, trees, 3) * 0.13);
    return [x + Math.sin(way) * out, z + Math.cos(way) * out, k] as const;
  })
    .filter(([px, pz]) => free(px, pz, 1))
    .map(([px, pz, k]) => {
      const grown = 0.85 + hash(k, 7, trees) * 0.45;
      return [
        new Matrix4()
          .makeRotationY(k * 1.7)
          .scale(new Vector3().setScalar(grown))
          .setPosition(px, 0, pz),
        "#ffffff",
      ];
    });
  const grown = Array.from({ length: Math.round(size * 5) }, (_, k) =>
    spot(k, Math.round(size * 5), 0.97),
  )
    .filter(([px, pz]) => free(px, pz, 0.4))
    .map(([px, pz], k): Placed => [
      new Matrix4()
        .makeRotationY(k)
        .scale(new Vector3().setScalar(0.8 + hash(k, 3, 9) * 0.7))
        .setPosition(px, 0.02, pz),
      "#ffffff",
    ]);
  root.add(many("tree", tall, false, 170), many("tuft", grown, false, 34));
  return root;
}
