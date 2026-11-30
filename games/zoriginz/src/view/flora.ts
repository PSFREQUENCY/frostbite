import {
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { hash } from "../rules/noise.ts";
import { leafColour } from "./colours.ts";
import { chunkSize, landAt, scatterOf, townAt } from "./space.ts";

// What grows and lies on a chunk, instanced so a whole forest is a few draw calls: broadleaf and conifer trees (their leaves by season,
// bare-ish in winter), boulders on hills and crags, reeds in the marsh, and grass that leans in a wind its vertex shader blows. A settlement
// keeps its square and the ring of its works clear. Every placement comes from the chunk's own hash, so a chunk grows the same way each time.
const trunkGeometry = new CylinderGeometry(0.16, 0.34, 1, 7);
trunkGeometry.translate(0, 0.5, 0);
// A broadleaf crown is a cluster of lumps, not one ball; a conifer is three tiers.
const crownGeometry =
  mergeGeometries(
    [
      [0, 0, 0, 1],
      [0.62, -0.18, 0.22, 0.72],
      [-0.55, -0.1, -0.28, 0.78],
      [0.12, 0.4, -0.5, 0.66],
      [-0.2, 0.28, 0.56, 0.62],
      [0.35, 0.55, 0.3, 0.5],
    ].map(([x = 0, y = 0, z = 0, r = 1]) =>
      new IcosahedronGeometry(r, 1).translate(x, y, z),
    ),
  ) ?? new IcosahedronGeometry(1, 1);
const pineGeometry =
  mergeGeometries(
    [
      [1, 1.3, 0.65],
      [0.78, 1.1, 1.35],
      [0.52, 0.95, 1.95],
    ].map(([r = 1, h = 1, y = 0]) =>
      new ConeGeometry(r, h, 9).translate(0, y, 0),
    ),
  ) ?? new ConeGeometry(1, 2.4, 7);
const rockGeometry = new DodecahedronGeometry(1, 0);
// A tuft is four blades leaning out from one root, so a meadow reads as grass with a quarter of the instances.
const bladeGeometry =
  mergeGeometries(
    [0, 1, 2, 3].map((blade) => {
      const one = new PlaneGeometry(0.07, 1, 1, 2);
      one.translate(0.05, 0.5, 0);
      one.rotateZ(-0.12 - blade * 0.05);
      one.rotateY((blade * Math.PI) / 2 + 0.4);
      return one;
    }),
  ) ?? new PlaneGeometry(0.08, 1, 1, 3);
const reedGeometry = new CylinderGeometry(0.02, 0.03, 1, 4);
reedGeometry.translate(0, 0.5, 0);

const bark = new MeshStandardMaterial({ color: "#4a3426", roughness: 0.9 });
const leaves = new MeshStandardMaterial({ roughness: 0.8 });
const stone = new MeshStandardMaterial({
  color: "#8b8794",
  flatShading: true,
  roughness: 0.92,
});

// Grass bends from its root, more at the tip, in a wind that travels across the land.
export const windUniform = { value: 0 };
export const grass = new MeshStandardMaterial({
  roughness: 0.85,
  side: DoubleSide,
});
grass.onBeforeCompile = (shader) => {
  shader.uniforms.windTime = windUniform;
  shader.vertexShader =
    `uniform float windTime;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
    vec4 root = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float sway = sin(windTime * 1.7 + root.x * 0.31 + root.z * 0.17) + 0.4 * sin(windTime * 3.1 + root.z * 0.7);
    transformed.x += sway * 0.14 * position.y * position.y;
    transformed.z += sway * 0.06 * position.y;`,
    );
};

interface Kinds {
  readonly grass: number;
  readonly reeds: number;
  readonly rocks: number;
  readonly trees: number;
  readonly conifers: number;
}

const counts: Readonly<Record<string, Kinds>> = {
  crags: { conifers: 0.4, grass: 60, reeds: 0, rocks: 34, trees: 4 },
  forest: { conifers: 0.45, grass: 260, reeds: 0, rocks: 6, trees: 60 },
  hills: { conifers: 0.3, grass: 480, reeds: 0, rocks: 16, trees: 8 },
  marsh: { conifers: 0, grass: 220, reeds: 260, rocks: 2, trees: 3 },
  meadow: { conifers: 0.1, grass: 760, reeds: 0, rocks: 3, trees: 6 },
  steppe: { conifers: 0, grass: 540, reeds: 0, rocks: 5, trees: 2 },
};

const matrix = new Matrix4();
const turn = new Quaternion();
const up = new Vector3(0, 1, 0);
const size = new Vector3();
const where = new Vector3();
const tone = new Color();

export function createFlora(
  seed: number,
  chunkX: number,
  chunkY: number,
  season: number,
  heightAt: (lx: number, lz: number) => number,
): Group {
  const group = new Group();
  const kinds = counts[landAt(seed, chunkX, chunkY)] ?? counts.meadow;
  if (kinds === undefined) return group;
  const town = townAt(seed, chunkX, chunkY);
  const random = scatterOf(hash(seed, chunkX, chunkY, 61));
  const spot = (
    clearing: number,
  ): { readonly x: number; readonly z: number } | null => {
    const x = (random() - 0.5) * chunkSize;
    const z = (random() - 0.5) * chunkSize;
    return town && Math.hypot(x, z) < clearing ? null : { x, z };
  };
  const place = (
    mesh: InstancedMesh,
    count: number,
    clearing: number,
    shape: (index: number, x: number, z: number) => void,
  ): void => {
    let made = 0;
    for (let index = 0; index < count; index += 1) {
      const at = spot(clearing);
      if (at === null) continue;
      shape(made, at.x, at.z);
      made += 1;
    }
    mesh.count = made;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  };
  const trees = kinds.trees;
  const trunks = new InstancedMesh(trunkGeometry, bark, trees);
  const crowns = new InstancedMesh(crownGeometry, leaves, trees);
  const pines = new InstancedMesh(pineGeometry, leaves, trees);
  let pineCount = 0;
  let crownCount = 0;
  place(trunks, trees, 40, (index, x, z) => {
    const height = 3 + random() * 4;
    const y = heightAt(x, z) - 0.2;
    turn.setFromAxisAngle(up, random() * Math.PI * 2);
    matrix.compose(where.set(x, y, z), turn, size.set(1, height, 1));
    trunks.setMatrixAt(index, matrix);
    const conifer = random() < kinds.conifers;
    leafColour(conifer, season, tone, random() - 0.5);
    const spread =
      (conifer ? 1.6 : 2.2) *
      (season === 3 && !conifer ? 0.7 : 1) *
      (0.8 + random() * 0.5);
    if (conifer) {
      matrix.compose(
        where.set(x, y + height * 0.45, z),
        turn,
        size.set(spread, spread * 1.3, spread),
      );
      pines.setMatrixAt(pineCount, matrix);
      pines.setColorAt(pineCount, tone);
      pineCount += 1;
    } else {
      matrix.compose(
        where.set(x, y + height + spread * 0.4, z),
        turn,
        size.set(spread, spread * 0.85, spread),
      );
      crowns.setMatrixAt(crownCount, matrix);
      crowns.setColorAt(crownCount, tone);
      crownCount += 1;
    }
  });
  pines.count = pineCount;
  crowns.count = crownCount;
  const rocks = new InstancedMesh(rockGeometry, stone, kinds.rocks);
  place(rocks, kinds.rocks, 34, (index, x, z) => {
    const scale = 0.4 + random() * random() * 3.2;
    turn.setFromAxisAngle(
      where.set(random(), 1, random()).normalize(),
      random() * 6,
    );
    matrix.compose(
      where.set(x, heightAt(x, z) + scale * 0.2, z),
      turn,
      size.set(scale, scale * 0.7, scale * 1.1),
    );
    rocks.setMatrixAt(index, matrix);
  });
  const blades = new InstancedMesh(bladeGeometry, grass, kinds.grass);
  const reeds = new InstancedMesh(reedGeometry, grass, kinds.reeds);
  const blade =
    ["#8fc067", "#6fa44d", "#c9a95c", "#9aa39a"][season] ?? "#6fa44d";
  for (const [mesh, count, height] of [
    [blades, kinds.grass, 0.55],
    [reeds, kinds.reeds, 1.6],
  ] as const)
    place(mesh, count, 15, (index, x, z) => {
      turn.setFromAxisAngle(up, random() * Math.PI * 2);
      matrix.compose(
        where.set(x, heightAt(x, z), z),
        turn,
        size.set(1, height * (0.6 + random() * 0.8), 1),
      );
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(
        index,
        tone.set(blade).offsetHSL(0, 0, (random() - 0.5) * 0.12),
      );
    });
  for (const mesh of [trunks, crowns, pines, rocks]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  group.add(trunks, crowns, pines, rocks, blades, reeds);
  return group;
}
