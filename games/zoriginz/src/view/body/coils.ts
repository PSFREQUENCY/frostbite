import {
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  InstancedMesh,
  Matrix4,
  type Material,
  type Object3D,
  Quaternion,
  TubeGeometry,
  Vector3,
} from "three";

import { noise } from "./pigments.ts";

// One tight coil: a little spring of three and a half turns, thin as a strand. Tens of thousands of these, as instances, make coily
// hair: packed so close that no single one is seen, only the texture of them, and a soft outline where their ends stand free. One
// shape a detail, shared by every head.
const shapes = new Map<number, BufferGeometry>();
export function coilGeometry(detail: number): BufferGeometry {
  const kept = shapes.get(detail);
  if (kept !== undefined) return kept;
  const points: Vector3[] = [];
  const steps = 9 + detail * 6;
  for (let at = 0; at <= steps; at += 1) {
    const t = at / steps;
    const angle = t * Math.PI * 2 * 3.5;
    points.push(
      new Vector3(Math.cos(angle) * 0.3, t - 0.5, Math.sin(angle) * 0.3),
    );
  }
  const made = new TubeGeometry(
    new CatmullRomCurve3(points),
    steps + 3,
    0.11,
    3,
    false,
  );
  shapes.set(detail, made);
  return made;
}

export interface Volume {
  readonly count: number;
  // How many more fine coils stand free beyond the outline, as a part of `count` (the soft halo of an afro or a puff); none if left out.
  readonly halo?: number;
  // Whether a curl may grow at a point of the head (in the head's own space): the face and the ears are left bare.
  readonly keep: (at: Vector3) => boolean;
  readonly radii: Vector3;
  readonly size: number;
}

// The outline of a head of coils is never a perfect ball: it swells and dips a little, differently for every head.
const lumps = (d: Vector3, seed: number): number =>
  Math.sin(d.x * 3.1 + seed) * Math.sin(d.y * 2.7 + seed * 1.7) +
  Math.sin(d.z * 3.7 + seed * 0.6) * Math.sin(d.x * 5.3 - d.y * 4.1 + seed);

// A point in the volume the keeper allows, between `from` and `to` of the way out to its outline.
function spotIn(
  parent: Object3D,
  volume: Volume,
  random: () => number,
  from: number,
  to: number,
  seed = 0,
): { at: Vector3; depth: number; drift: number } {
  let at = new Vector3(0, volume.radii.y, 0);
  let depth = 1;
  let drift = 0;
  for (let tries = 0; tries < 24; tries += 1) {
    const direction = new Vector3(
      random() * 2 - 1,
      random() * 2 - 1,
      random() * 2 - 1,
    ).normalize();
    drift = lumps(direction, seed);
    depth = random();
    const reach = (from + (to - from) * depth) * (1 + drift * 0.035);
    at = direction.multiply(volume.radii).multiplyScalar(reach);
    if (volume.keep(at.clone().add(parent.position))) break;
  }
  return { at, depth, drift };
}

// A cloud of coils in an ellipsoid, as instances on `parent`: packed through its outer shell, each growing outward with a lean and a
// twist of its own, dark at the root and catching the light at the tip; and a halo of finer ones standing free of the outline.
export function curls(
  parent: Object3D,
  volume: Volume,
  material: Material,
  colour: string,
  seed: number,
  detail: number,
): InstancedMesh {
  const random = noise(seed);
  const halo = Math.round(volume.count * (volume.halo ?? 0));
  const mesh = new InstancedMesh(
    coilGeometry(detail),
    material,
    volume.count + halo,
  );
  const base = new Color(colour);
  const tip = base.clone().lerp(new Color("#8a5a34"), 0.16);
  const matrix = new Matrix4();
  const up = new Vector3(0, 1, 0);
  const lean = new Vector3();
  for (let at = 0; at < volume.count + halo; at += 1) {
    const free = at >= volume.count;
    const spot = free
      ? spotIn(parent, volume, random, 0.98, 1.06, seed)
      : spotIn(parent, volume, random, 0.78, 1, seed);
    // Outward, leaning its own way: coils tangle, they do not stand like pins.
    lean
      .set(random() - 0.5, random() - 0.5, random() - 0.5)
      .multiplyScalar(free ? 1.6 : 1.1)
      .add(spot.at.clone().normalize());
    const spin = new Quaternion()
      .setFromUnitVectors(up, lean.normalize())
      .multiply(new Quaternion().setFromAxisAngle(up, random() * Math.PI * 2));
    const scale = volume.size * (0.7 + random() * 0.6);
    matrix.compose(
      spot.at,
      spin,
      free
        ? new Vector3(
            scale * 0.75,
            scale * (0.9 + random() * 0.5),
            scale * 0.75,
          )
        : new Vector3(scale, scale * (0.9 + random() * 0.7), scale),
    );
    mesh.setMatrixAt(at, matrix);
    const light = free ? 1 : spot.depth;
    const tint = base
      .clone()
      .multiplyScalar(0.5 + 0.4 * light)
      .lerp(tip, light * light * random());
    mesh.setColorAt(at, tint);
  }
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}
