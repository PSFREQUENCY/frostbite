import {
  BufferGeometry,
  CapsuleGeometry,
  Color,
  InstancedMesh,
  Object3D,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { clay } from "./clay.ts";

// Townsfolk: little clay people in bright clothes who make a place feel lived in. Each one walks a line back and forth (a pavement, an
// aisle), stops now and then to look at something, chats, and bobs as they go; one instanced mesh for all of them.

export interface Path {
  // Where the line starts and ends (x, z), how fast they walk it (m/s), and how long they stop at each end.
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  readonly speed: number;
  readonly pause: number;
  readonly height?: number;
}

export interface Folk {
  readonly mesh: InstancedMesh;
  update(time: number): void;
}

const clothes = [
  "#e0464a",
  "#f2c74a",
  "#3fb4e8",
  "#7a5af5",
  "#39c46a",
  "#ff7ab0",
  "#efe3c8",
  "#ff9a3a",
  "#2fd3c7",
];

function personShape(): BufferGeometry {
  const body = new CapsuleGeometry(0.16, 0.5, 4, 8);
  body.translate(0, 0.5, 0);
  const head = new SphereGeometry(0.14, 10, 8);
  head.translate(0, 1.05, 0);
  const legs = new CapsuleGeometry(0.11, 0.3, 3, 6);
  legs.translate(0, 0.2, 0);
  const made = mergeGeometries([body, head, legs]) ?? body;
  for (const part of [body, head, legs]) part.dispose();
  return made;
}

export function createFolk(paths: readonly Path[], seed: number): Folk {
  const mesh = new InstancedMesh(
    personShape(),
    clay("#ffffff", { prints: 0.03 }),
    Math.max(1, paths.length),
  );
  mesh.castShadow = true;
  mesh.count = paths.length;
  const colour = new Color();
  paths.forEach((_, index) =>
    mesh.setColorAt(
      index,
      colour.set(clothes[(index * 7 + seed) % clothes.length] ?? "#ffffff"),
    ),
  );
  const placed = new Object3D();
  return {
    mesh,
    update(time) {
      paths.forEach((path, index) => {
        const [ax, az] = path.from;
        const [bx, bz] = path.to;
        const length = Math.max(0.1, Math.hypot(bx - ax, bz - az));
        const walk = length / path.speed;
        const cycle = (walk + path.pause) * 2;
        const t = (time + index * 2.3 + seed) % cycle;
        const leg =
          t < walk
            ? t / walk
            : t < walk + path.pause
              ? 1
              : t < walk * 2 + path.pause
                ? 1 - (t - walk - path.pause) / walk
                : 0;
        const moving =
          t < walk || (t >= walk + path.pause && t < walk * 2 + path.pause);
        const back = t >= walk + path.pause && t < cycle - path.pause;
        placed.position.set(
          ax + (bx - ax) * leg,
          (path.height ?? 0) +
            (moving ? Math.abs(Math.sin(time * 9 + index)) * 0.05 : 0),
          az + (bz - az) * leg,
        );
        placed.rotation.set(
          0,
          Math.atan2(bx - ax, bz - az) +
            (back ? Math.PI : 0) +
            (moving ? 0 : Math.sin(time + index) * 0.6),
          moving ? Math.sin(time * 9 + index) * 0.06 : 0,
        );
        const size = 0.85 + ((index * 13) % 7) * 0.05;
        placed.scale.set(size, size, size);
        placed.updateMatrix();
        mesh.setMatrixAt(index, placed.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
