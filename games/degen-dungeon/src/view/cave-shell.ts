import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  Uint32BufferAttribute,
  Vector3,
} from "three";

import { bazaar, caveWay } from "../rules/caves.ts";
import { hash } from "./hash.ts";
import { caveFloor } from "./hill.ts";
import type { Placed } from "./kit/kit.ts";
import type { Solid } from "./pavement.ts";

// The caves as one hollow in the rock (`caves.ts` dresses it): from the way in to the bazaar's far wall, as wide as the rules let a body
// walk and a little wider, opening out into the chambers and closing down to the passages between them, its walls and roof uneven, its
// floor worn. What grows in it is worked out here too, as the rock near a crystal takes the crystal's light.
const middle = 60;
const pieces = [...caveWay, bazaar].map(({ x0, x1, z0, z1 }) => ({
  half: (z1 - z0) / 200,
  x0: x0 / 100,
  x1: x1 / 100,
}));
const ends = 4;
export const from = 1_200 - ends;
export const to = 1_420 + ends;

// Half as wide as it is at `x` (metres), and as high.
export const halfAt = (x: number): number =>
  Math.max(
    0.2,
    ...pieces.map(({ half, x0, x1 }) => {
      const off = Math.max(0, x0 - x, x - x1) / ends;
      return off >= 1 ? 0 : (half + 0.7) * Math.sqrt(1 - off * off);
    }),
  );
export const highAt = (x: number): number =>
  Math.min(5.4, halfAt(x) * 2) + Math.max(0, halfAt(x) - 7) * 0.24;

const wave = (x: number, y: number, z: number): number =>
  Math.sin(x * 0.61 + z * 0.23) * 0.4 +
  Math.sin(z * 0.83 - x * 0.31 + y * 0.9) * 0.3 +
  Math.sin(x * 1.7 + y * 2.1) * 0.18 +
  Math.sin(z * 2.3 + y * 1.3 + x) * 0.12;

// A crystal: where, how big, which way it leans, and its colour.
export interface Gem {
  readonly big: boolean;
  readonly colour: string;
  readonly lean: number;
  readonly size: number;
  readonly turn: number;
  readonly x: number;
  readonly z: number;
}
const shine = ["#cfe4ff", "#7fdcff", "#a56bff", "#2fc07a", "#ff7fbe"];
export const gems: readonly Gem[] = Array.from({ length: 150 }, (_, k) => {
  const x = 1_202 + k * 1.05 + hash(k, 1, 31) * 0.8;
  const side = k % 2 === 0 ? 1 : -1;
  const size = 0.45 + hash(k, 2, 31) ** 2 * 1.5;
  return {
    big: k % 5 === 0,
    colour: shine[Math.floor(x / 9 + hash(k, 3, 31)) % shine.length] ?? "#fff",
    lean: -side * (0.1 + hash(k, 4, 31) * 0.4),
    size,
    turn: hash(k, 5, 31) * 6.28,
    x,
    z: middle + side * (halfAt(x) - 0.35 - hash(k, 6, 31) * 0.5),
  };
}).filter(({ x }) => x < 1_358);
// Pillars where dripstone has met in the great grotto, off the way through it.
const pillars = Array.from({ length: 9 }, (_, k) => ({
  size: 1.3 + hash(k, 1, 77) * 0.8,
  x: 1_305 + (k % 3) * 14 + hash(k, 2, 77) * 4,
  z: [30, 44, 78, 90][k % 4] ?? 30,
}));
export const caveSolids: readonly Solid[] = [
  ...gems
    .filter(({ size }) => size > 0.8)
    .map(({ size, x, z }) => ({ r: size * 0.55, x, z })),
  ...pillars.map(({ size, x, z }) => ({ r: size * 0.42, x, z })),
];

const up = new Vector3(0, 1, 0);
const along = new Vector3(1, 0, 0);
const setAt = (
  x: number,
  y: number,
  z: number,
  [wide, tall]: readonly [number, number],
  turn: number,
  lean = 0,
): Matrix4 =>
  new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion()
      .setFromAxisAngle(along, lean)
      .multiply(new Quaternion().setFromAxisAngle(up, turn)),
    new Vector3(wide, tall, wide),
  );
export const clusters = (big: boolean): readonly Placed[] =>
  gems
    .filter((gem) => gem.big === big)
    .map(({ colour, lean, size, turn, x, z }) => [
      setAt(x, caveFloor(x) - 0.03, z, [size, size], turn, lean),
      colour,
    ]);
// What hangs from the roof, what has grown up under it, and the pillars.
export const drips = (): readonly Placed[] => [
  ...Array.from({ length: 130 }, (_, k): Placed => {
    const x = 1_202 + hash(k, 1, 53) * 215;
    const over = (hash(k, 2, 53) - 0.5) * 1.5;
    const size = 0.5 + hash(k, 3, 53) * 1.1;
    const y = caveFloor(x) + highAt(x) * Math.sqrt(1 - over * over) + 0.15;
    return [setAt(x, y, middle + over * halfAt(x), [size, size], k), "#ffffff"];
  }),
  ...pillars.flatMap(({ size, x, z }, k): Placed[] => {
    const part = (z - middle) / halfAt(x);
    const tall = highAt(x) * Math.sqrt(Math.max(0.1, 1 - part * part));
    return [
      [setAt(x, caveFloor(x), z, [size, -tall * 0.34], k), "#ffffff"],
      [setAt(x, caveFloor(x) + tall, z, [size, tall * 0.34], k + 1), "#ffffff"],
    ];
  }),
];

export function caveRock(): BufferGeometry {
  const rows = to - from;
  const round = 44;
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const lights = gems.map((gem) => ({
    ...gem,
    glow: new Color(gem.colour).multiplyScalar(gem.size * 1.5),
  }));
  const own = new Color();
  for (let row = 0; row <= rows; row += 1) {
    const x = from + row;
    const floor = caveFloor(x);
    const [half, high] = [halfAt(x), highAt(x)];
    const near = lights.filter((light) => Math.abs(light.x - x) < 6);
    for (let k = 0; k <= round; k += 1) {
      // Over the roof from one wall's foot to the other's, then back along the floor.
      const over = k / 30;
      const top = k <= 30;
      const angle = Math.PI * over;
      const across = top ? Math.cos(angle) : -1 + ((k - 30) / 14) * 2;
      const lift = top ? Math.sin(angle) ** 0.62 : 0;
      const z = middle + across * half;
      const bump = wave(x, lift * high, z);
      const y = top
        ? floor + lift * (high + bump * 1.2) - (lift < 0.05 ? 0.2 : 0)
        : floor - 0.04 + Math.min(0.03, bump * 0.05);
      const out =
        top && lift > 0.05 ? Math.sign(across) * (bump + 0.9) * 0.5 : 0;
      position.push(x, y, z + out);
      own.set(top ? "#5c4f78" : "#7a6b98");
      if (top) own.multiplyScalar(0.75 + 0.35 * (1 - lift) + bump * 0.12);
      for (const { glow, size, x: gx, z: gz } of near) {
        const gap = Math.hypot(gx - x, gz - z, y - floor - size * 0.6);
        const part = 0.55 / (1 + gap * gap * 1.4);
        own.r += glow.r * part;
        own.g += glow.g * part;
        own.b += glow.b * part;
      }
      colour.push(own.r, own.g, own.b);
      if (row === rows || k === round) continue;
      const a = row * (round + 1) + k;
      index.push(a, a + 1, a + round + 1, a + 1, a + round + 2, a + round + 1);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(position, 3));
  shape.setAttribute("color", new Float32BufferAttribute(colour, 3));
  shape.setIndex(new Uint32BufferAttribute(index, 1));
  shape.computeVertexNormals();
  return shape;
}

// Keeps a camera in the rock's hollow with whoever it follows underground, short of the walls and the roof.
export function keepInCave(at: Vector3): void {
  if (at.x < from || at.x > to || Math.abs(at.z - middle) > 60) return;
  const wide = Math.max(0.5, halfAt(at.x) - 1.3);
  at.z = Math.min(middle + wide, Math.max(middle - wide, at.z));
  const part = (at.z - middle) / (wide + 1.3);
  at.y = Math.min(
    at.y,
    caveFloor(at.x) + highAt(at.x) * Math.sqrt(1 - part * part) - 0.5,
  );
}
