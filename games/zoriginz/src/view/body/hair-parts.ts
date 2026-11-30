import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { Look } from "./look.ts";

// The pieces coily hair is made of: one tight coil (instanced by the thousand), a clumped cloud for far off, and locs.
export const coil = new TubeGeometry(
  new CatmullRomCurve3(
    Array.from({ length: 14 }, (_, index) => {
      const t = index / 13;
      return new Vector3(
        Math.cos(t * Math.PI * 4) * 0.0042,
        t * 0.02,
        Math.sin(t * Math.PI * 4) * 0.0042,
      );
    }),
  ),
  10,
  0.0015,
  3,
  false,
);
export const hairMaterial = new MeshStandardMaterial({
  metalness: 0,
  roughness: 0.74,
  vertexColors: true,
});
export const coilMaterial = new MeshStandardMaterial({
  metalness: 0,
  roughness: 0.72,
});
const up = new Vector3(0, 1, 0);

export interface Volume {
  readonly centre: Vector3;
  readonly radii: Vector3;
}

export function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export const direction = (next: () => number): Vector3 => {
  const z = next() * 2 - 1;
  const angle = next() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return new Vector3(Math.cos(angle) * r, z, Math.sin(angle) * r);
};

// Coils filling a volume (or only its skin, for a close crop), skipping where `skip` says the face or the ears are.
export function coils(
  volume: Volume,
  count: number,
  colour: string,
  next: () => number,
  shell: boolean,
  skip: (p: Vector3) => boolean,
): InstancedMesh {
  const mesh = new InstancedMesh(coil, coilMaterial, count);
  const base = new Color(colour);
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const twist = new Quaternion();
  let placed = 0;
  for (let attempt = 0; attempt < count * 4 && placed < count; attempt += 1) {
    const u = direction(next);
    const depth = shell ? 1 : 1 - 0.45 * next() ** 3;
    const p = u
      .clone()
      .multiply(volume.radii)
      .multiplyScalar(depth)
      .add(volume.centre);
    if (skip(p)) continue;
    turn.setFromUnitVectors(
      up,
      u.clone().add(direction(next).multiplyScalar(0.6)).normalize(),
    );
    twist.setFromAxisAngle(u, next() * Math.PI * 2);
    const size = (shell ? 0.55 : 0.7) + next() * 0.6;
    mesh.setMatrixAt(
      placed,
      matrix.compose(p, twist.multiply(turn), new Vector3(size, size, size)),
    );
    mesh.setColorAt(
      placed,
      base.clone().multiplyScalar(0.55 + 0.5 * depth + (next() - 0.5) * 0.15),
    );
    placed += 1;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

// A clumped cloud with the volume's outline, for hair seen from afar.
export function cloud(
  volume: Volume,
  colour: string,
  next: () => number,
): Mesh {
  const geometry = new IcosahedronGeometry(1, 3);
  const position = geometry.getAttribute("position");
  const colours = new Float32Array(position.count * 3);
  const base = new Color(colour);
  const lumps = Array.from({ length: 24 }, () => direction(next));
  for (let index = 0; index < position.count; index += 1) {
    const v = new Vector3().fromBufferAttribute(position, index);
    const bump = lumps.reduce(
      (sum, lump) => sum + Math.max(0, v.dot(lump) - 0.9) * 6,
      0,
    );
    const r = 0.94 + Math.min(0.12, bump * 0.12);
    position.setXYZ(
      index,
      v.x * volume.radii.x * r + volume.centre.x,
      v.y * volume.radii.y * r + volume.centre.y,
      v.z * volume.radii.z * r + volume.centre.z,
    );
    const tone = base.clone().multiplyScalar(0.7 + (r - 0.94) * 3);
    colours.set([tone.r, tone.g, tone.b], index * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return new Mesh(geometry, hairMaterial);
}

// A geometry in one colour, for the hair material's vertex colours.
export function painted(geometry: BufferGeometry, tone: Color): BufferGeometry {
  const count = geometry.getAttribute("position").count;
  const colours = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1)
    colours.set([tone.r, tone.g, tone.b], index * 3);
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  return geometry;
}

export function locs(look: Look, h: number, next: () => number): Mesh {
  const strands: BufferGeometry[] = [];
  for (let index = 0; index < 30; index += 1) {
    const angle =
      (index / 30) * Math.PI * 1.7 + Math.PI * 0.65 + (next() - 0.5) * 0.2;
    const lift = 0.12 + next() * 0.06;
    const root = new Vector3(
      Math.sin(angle) * 0.07,
      lift,
      Math.cos(angle) * 0.08 - 0.01,
    ).multiplyScalar(h);
    const out = new Vector3(
      Math.sin(angle),
      0,
      Math.cos(angle) - 0.2,
    ).normalize();
    const length = (0.2 + next() * 0.12) * h;
    const curve = new CatmullRomCurve3([
      root,
      root
        .clone()
        .addScaledVector(out, 0.03 * h)
        .add(new Vector3(0, 0.005 * h, 0)),
      root
        .clone()
        .addScaledVector(out, 0.05 * h)
        .add(new Vector3(0, -length * 0.4, 0)),
      root
        .clone()
        .addScaledVector(out, 0.055 * h)
        .add(new Vector3(0, -length, -0.01 * h)),
    ]);
    strands.push(new TubeGeometry(curve, 10, 0.0065 * h, 5, false));
  }
  return new Mesh(
    painted(
      mergeGeometries(strands) ?? new BufferGeometry(),
      new Color(look.hairColour),
    ),
    hairMaterial,
  );
}
