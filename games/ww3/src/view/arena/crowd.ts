import {
  BufferGeometry,
  CapsuleGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  Object3D,
  SphereGeometry,
  type Group,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { clay, glow } from "../clay.ts";
import { aisleHalf, standsFrom } from "./hall.ts";

// The crowd: rows of fans on raked stands round the ring, each a little clay figure in a bright shirt (one instanced mesh), who bob in
// their seats, jump up on a big moment and hold up signs; and the flashes of their phones, which sparkle when something huge lands.
// How many there are follows the quality step.

export interface Crowd {
  // Moves the crowd on: `heat` 0 (quiet) to 1 (on their feet).
  update(time: number, heat: number): void;
  // Phones flash for a moment.
  flash(strength: number): void;
}

const shirts = [
  "#e0464a",
  "#f2c74a",
  "#3fb4e8",
  "#7a5af5",
  "#39c46a",
  "#ff7ab0",
  "#efe3c8",
  "#ff9a3a",
  "#2fd3c7",
  "#ffffff",
];
const skins = [
  "#f1cfb0",
  "#e0b590",
  "#c99a72",
  "#b07b52",
  "#8d5a3b",
  "#4a2c1d",
];

function fanShape(): BufferGeometry {
  const torso = new CapsuleGeometry(0.17, 0.32, 4, 8);
  torso.translate(0, 0.42, 0);
  const head = new SphereGeometry(0.13, 10, 8);
  head.translate(0, 0.86, 0);
  const made = mergeGeometries([torso, head]) ?? torso;
  torso.dispose();
  head.dispose();
  return made;
}

interface Seat {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly beat: number;
}

export function createCrowd(parent: Group, amount: number): Crowd {
  const seats: Seat[] = [];
  let state = 97;
  const next = (): number => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
  const rows = Math.max(3, Math.round(10 * amount));
  for (let row = 0; row < rows; row += 1) {
    const radius = standsFrom + row * 1.05 + 0.5;
    const y = -1 + (row + 1) * 0.55;
    const count = Math.round(
      ((radius * Math.PI * 2) / 0.62) * Math.min(1, 0.45 + amount * 0.55),
    );
    for (let at = 0; at < count; at += 1) {
      const turn = (at / count) * Math.PI * 2;
      // Leave the aisle to the stage (the far side) open.
      if (Math.abs(turn - Math.PI) < aisleHalf * 1.2) continue;
      const x = Math.sin(turn) * radius + (next() - 0.5) * 0.2;
      const z = Math.cos(turn) * radius + (next() - 0.5) * 0.2;
      seats.push({
        beat: next() * Math.PI * 2,
        x,
        y,
        yaw: Math.atan2(-x, -z),
        z,
      });
    }
  }
  const fans = new InstancedMesh(
    fanShape(),
    clay("#ffffff", { prints: 0.02, rim: 0.12 }),
    Math.max(1, seats.length),
  );
  const colour = new Color();
  seats.forEach((_, index) => {
    fans.setColorAt(
      index,
      colour.set(
        index % 7 === 0
          ? (skins[index % skins.length] ?? "#c99a72")
          : (shirts[index % shirts.length] ?? "#ffffff"),
      ),
    );
  });
  fans.frustumCulled = false;
  parent.add(fans);
  const phones = new InstancedMesh(
    new SphereGeometry(0.05, 6, 4),
    glow("#fff6d8", 3),
    64,
  );
  phones.frustumCulled = false;
  parent.add(phones);
  const dummy = new Object3D();
  const hidden = new Matrix4().makeScale(0, 0, 0);
  let flashUntil = 0;
  let flashStrength = 0;
  let lastTime = 0;
  let lastDrawn = -1;
  return {
    flash(strength) {
      flashUntil = lastTime + 0.6;
      flashStrength = strength;
    },
    update(time, heat) {
      lastTime = time;
      // A crowd moves at a fan's pace: fifteen times a second is plenty.
      if (time - lastDrawn < 1 / 15) return;
      lastDrawn = time;
      seats.forEach((seat, index) => {
        const bob =
          Math.max(0, Math.sin(time * (3 + heat * 5) + seat.beat)) *
          (0.04 + heat * 0.2);
        dummy.position.set(seat.x, seat.y + bob, seat.z);
        dummy.rotation.set(
          0,
          seat.yaw,
          Math.sin(time * 1.3 + seat.beat) * 0.06,
        );
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        fans.setMatrixAt(index, dummy.matrix);
      });
      fans.instanceMatrix.needsUpdate = true;
      const flashing = time < flashUntil;
      for (let index = 0; index < phones.count; index += 1) {
        const seat =
          seats[
            (index * 37 + Math.floor(time * 9)) % Math.max(1, seats.length)
          ];
        const on =
          seat !== undefined &&
          (flashing
            ? index < 64 * flashStrength
            : (index + Math.floor(time * 4)) % 23 === 0);
        if (!on || seat === undefined) {
          phones.setMatrixAt(index, hidden);
          continue;
        }
        dummy.position.set(seat.x, seat.y + 1.25, seat.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        phones.setMatrixAt(index, dummy.matrix);
      }
      phones.instanceMatrix.needsUpdate = true;
    },
  };
}
