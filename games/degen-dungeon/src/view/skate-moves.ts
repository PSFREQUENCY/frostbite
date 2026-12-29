import { Matrix4, type Quaternion, Vector3 } from "three";

import { parkMiddle, railHalf, rails, railTall } from "../rules/skate-park.ts";

// The moves on a board, as curves: a pop off the tail, the board turning under the feet, the back foot along the ground in a push, a turn
// in the air over a lip, and a rail to come down on. Nothing here is in the rules (`rules/skate.ts` has how a board rolls); it is all to
// be looked at.
export const popLasts = 0.62;
const ease = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
export const eased = ease;

// The tricks off the ground, by how many times the rider has asked in the air: how far round the board goes under them, along itself (a
// flip) and flat (a shove).
export interface Trick {
  readonly flip: number;
  readonly name: string;
  readonly shove: number;
}
export const flat: readonly Trick[] = [
  { flip: 0, name: "OLLIE", shove: 0 },
  { flip: 1, name: "KICKFLIP", shove: 0 },
  { flip: 1, name: "360 FLIP", shove: 1 },
];
// Crouched as they ask, they scoop it round instead.
export const scooped: readonly Trick[] = [
  { flip: 0, name: "POP SHOVE-IT", shove: 0.5 },
  { flip: -1, name: "HEELFLIP", shove: 0 },
  { flip: -1, name: "LASER FLIP", shove: -1 },
];
// Over a lip: straight up and round; a hand on the board; and round again, and again.
export const airs: readonly {
  readonly name: string;
  readonly turns: number;
}[] = [
  { name: "FRONTSIDE AIR", turns: 0 },
  { name: "INDY GRAB", turns: 0 },
  { name: "540", turns: 1 },
  { name: "900", turns: 2 },
];

// How high a pop is (metres) part of the way through it, and how far its nose is up (radians).
export const popHeight = (part: number, high: number): number =>
  part <= 0 || part >= 1 ? 0 : high * 4 * part * (1 - part);
export function popPitch(part: number): number {
  if (part <= 0 || part >= 1) return 0;
  return part < 0.2
    ? 0.62 * ease(part / 0.2)
    : part < 0.5
      ? 0.62 * (1 - ease((part - 0.2) / 0.3))
      : -0.14 * Math.sin(((part - 0.5) / 0.5) * Math.PI);
}
// How far round the board has gone: from just after the pop till it is caught.
export const spun = (part: number): number => ease((part - 0.16) / 0.56);

// A push: where the back foot is, from the middle of the board (metres to its side, up, and ahead), part of the way through one; and how
// far the rider is turned to face ahead for it (0 to 1).
export const pushLasts = 0.74;
export function pushFoot(part: number): readonly [number, number, number] {
  const at = (
    from: readonly [number, number, number],
    to: readonly [number, number, number],
    t: number,
    lift: number,
  ): readonly [number, number, number] => {
    const k = ease(t);
    return [
      from[0] + (to[0] - from[0]) * k,
      from[1] + (to[1] - from[1]) * k + lift * Math.sin(k * Math.PI),
      from[2] + (to[2] - from[2]) * k,
    ];
  };
  const [on, down, back] = [
    [0, 0.12, -0.2],
    [0.24, 0, 0.3],
    [0.24, 0, -0.62],
  ] as const;
  return part < 0.26
    ? at(on, down, part / 0.26, 0.1)
    : part < 0.66
      ? at(down, back, (part - 0.26) / 0.4, 0)
      : at(back, on, (part - 0.66) / 0.34, 0.16);
}

// The rail a board is over, close enough and going its way: where along the middle of it (metres), or null.
export function railUnder(
  x: number,
  z: number,
  heading: number,
): { readonly x: number; readonly y: number } | null {
  if (Math.abs(Math.sin(heading)) < 0.86) return null;
  const [dx, dz] = [x * 100 - parkMiddle.x, z * 100 - parkMiddle.z];
  const on = rails.find(
    (rail) =>
      Math.abs(dx - rail.x) < 60 && Math.abs(dz - rail.z) < railHalf - 10,
  );
  return on === undefined
    ? null
    : { x: (parkMiddle.x + on.x) / 100, y: railTall / 100 };
}

// A board's frame from the way it goes and what is up for it: ahead is as near to that way as the slope lets it be.
const basis = new Matrix4();
const [side, ahead, over] = [new Vector3(), new Vector3(), new Vector3()];
export function framed(way: Vector3, up: Vector3, out: Quaternion): Quaternion {
  over.copy(up).normalize();
  ahead.copy(way).addScaledVector(over, -way.dot(over)).normalize();
  side.crossVectors(over, ahead);
  return out.setFromRotationMatrix(basis.makeBasis(side, over, ahead));
}
