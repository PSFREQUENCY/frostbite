import {
  BufferGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Mesh,
  SphereGeometry,
  TorusGeometry,
  type Material,
  type Object3D,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// The few shapes every sculpted thing is pressed from, made once each and shared (scaled per use), and a helper that sets one in place.

const shapes = new Map<string, BufferGeometry>();

function shared(key: string, make: () => BufferGeometry): BufferGeometry {
  const found = shapes.get(key);
  if (found !== undefined) return found;
  const made = make();
  shapes.set(key, made);
  return made;
}

export const ball = (detail = 1): BufferGeometry =>
  shared(`ball${String(detail)}`, () => new SphereGeometry(1, 10 + detail * 6, 8 + detail * 4));
export const pill = (): BufferGeometry => shared("pill", () => new CapsuleGeometry(1, 1, 6, 14));
export const tube = (): BufferGeometry => shared("tube", () => new CylinderGeometry(1, 1, 1, 14, 1));
export const cone = (): BufferGeometry => shared("cone", () => new ConeGeometry(1, 1, 14, 1));
export const box = (): BufferGeometry => shared("box", () => new RoundedBoxGeometry(1, 1, 1, 3, 0.12));
export const ring = (): BufferGeometry => shared("ring", () => new TorusGeometry(1, 0.22, 8, 20));
export const coil = (): BufferGeometry => shared("coil", () => new TorusGeometry(1, 0.42, 5, 8));

export interface Placed {
  readonly at?: readonly [number, number, number];
  readonly size?: readonly [number, number, number];
  readonly turn?: readonly [number, number, number];
  readonly shadow?: boolean;
}

// A piece of clay of a shape and a material, placed in a parent.
export function piece(
  parent: Object3D,
  geometry: BufferGeometry,
  material: Material,
  placed: Placed = {},
): Mesh {
  const mesh = new Mesh(geometry, material);
  const [x, y, z] = placed.at ?? [0, 0, 0];
  const [sx, sy, sz] = placed.size ?? [1, 1, 1];
  const [rx, ry, rz] = placed.turn ?? [0, 0, 0];
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = placed.shadow ?? true;
  parent.add(mesh);
  return mesh;
}

// A limb between a joint and the next: a pill hanging straight down from the joint, `length` long and `radius` thick.
export function limb(parent: Object3D, material: Material, length: number, radius: number, taper = 1): Mesh {
  return piece(parent, pill(), material, {
    at: [0, -length / 2, 0],
    size: [radius * taper, length / 3, radius],
  });
}
