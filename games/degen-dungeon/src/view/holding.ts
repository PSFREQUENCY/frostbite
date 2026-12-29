import { type Object3D, Quaternion, Vector3 } from "three";

import { bring, type Limb, shortOf } from "./heroes/limbs.ts";

// Somebody holding on: their hands on what is there to hold and their feet where they go, once the pose of whatever they are doing is on
// them. Someone too short to reach the bars from the seat slides up to them, as anybody would.
export interface Limbs {
  readonly feet: readonly [Limb, Limb];
  readonly hands: readonly [Limb, Limb];
  // On all fours, its forelegs are its hands.
  readonly quad?: boolean;
  // How high each ankle is over the sole, and how each foot is turned standing flat, facing +z (measured as they were made).
  readonly flat?: readonly [Quaternion, Quaternion];
  readonly soles?: readonly [number, number];
  // Closes a hand round what it holds: which (0 the left), how far the palm is turned down onto it, and how far it is closed (0 to 1).
  readonly close?: (side: 0 | 1, palm: number, part: number) => void;
}
// Places in the world.
export interface Hold {
  readonly feet?: readonly [Vector3, Vector3] | undefined;
  readonly hands: readonly [Vector3, Vector3];
  readonly palms: number;
  readonly part: number;
}
const sides = [0, 1] as const;
const [elbow, knee, on] = [new Vector3(), new Vector3(), new Vector3()];

export function holdOn(root: Object3D, limbs: Limbs, hold: Hold): void {
  const { feet, hands, palms, part } = hold;
  if (part <= 0) return;
  // Up to the bars: along the ground only, and no more than a hand's length or two.
  on.set(0, 0, 0);
  for (const side of sides) on.add(shortOf(limbs.hands[side], hands[side]));
  on.multiplyScalar(part / 2).setY(0);
  root.position.add(on.clampLength(0, 0.34));
  for (const side of sides) {
    const out = side === 0 ? 1 : -1;
    elbow.set(out * 0.7, -1, -0.25).applyQuaternion(root.quaternion);
    bring(limbs.hands[side], hands[side], elbow, part);
    limbs.close?.(side, palms, part);
    const foot = feet?.[side];
    if (foot === undefined) continue;
    knee.set(out * 0.3, 0.45, 1).applyQuaternion(root.quaternion);
    bring(limbs.feet[side], foot, knee, part);
  }
}

// Limbs with how their feet stand measured, as the body was made: at rest, facing +z, on the ground at 0 (`size` times as big since).
export function rested(limbs: Limbs, size = 1): Limbs {
  const [left, right] = limbs.feet.map(({ end, foot }) => {
    foot?.updateWorldMatrix(true, false);
    return {
      high: end(new Vector3()).y * size,
      turn: foot?.getWorldQuaternion(new Quaternion()) ?? new Quaternion(),
    };
  });
  return left === undefined || right === undefined
    ? limbs
    : {
        ...limbs,
        flat: [left.turn, right.turn],
        soles: [left.high, right.high],
      };
}

// The nearer hand to one place (a door's handle), as far as it can be reached from where they stand.
export function reachOut(
  root: Object3D,
  limbs: Limbs,
  to: Vector3,
  part: number,
): void {
  if (part <= 0) return;
  const short = sides.map((side) => shortOf(limbs.hands[side], to));
  const [left = 9, right = 9] = short.map((way) => way.length());
  const side = left <= right ? 0 : 1;
  const near = 1 - Math.min(1, Math.max(0, Math.min(left, right) - 0.4) / 0.4);
  // A step in, if it is just out of reach.
  on.copy(short[side] ?? on.set(0, 0, 0)).setY(0);
  root.position.add(on.multiplyScalar(part * near).clampLength(0, 0.4));
  elbow.set(side === 0 ? 0.6 : -0.6, -1, -0.3).applyQuaternion(root.quaternion);
  bring(limbs.hands[side], to, elbow, part * near);
  limbs.close?.(side, 0.5, part * near);
}

// Somebody standing on a thing that moves under them, a board: where they stand and which way up they are, a place for the sole of each
// foot, and where their hands are held out to (shares of their height: to their own side, up from their feet, and ahead).
export interface Stance {
  readonly at: Vector3;
  readonly feet: readonly [Vector3, Vector3];
  // What their right hand has hold of, if anything.
  readonly grab: Vector3 | null;
  readonly hands: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
  ];
  readonly turn: Quaternion;
  readonly up: Vector3;
}
const [stood, whole] = [new Quaternion(), new Quaternion()];
export function standOn(
  root: Object3D,
  limbs: Limbs,
  { at, feet, grab, hands, turn, up }: Stance,
  tall: number,
): void {
  const flat = sides.map((side) => {
    return {
      high: limbs.soles?.[side] ?? 0.08,
      turn: limbs.flat?.[side] ?? null,
    };
  });
  root.position.copy(at);
  root.quaternion.copy(turn);
  root.updateWorldMatrix(true, true);
  for (const side of sides) {
    const out = side === 0 ? 1 : -1;
    const limb = limbs.feet[side];
    on.copy(feet[side]).addScaledVector(up, flat[side]?.high ?? 0.08);
    knee.set(out * 0.55, 0.3, 1).applyQuaternion(turn);
    bring(limb, on, knee);
    const rest = flat[side]?.turn ?? null;
    if (limb.foot !== undefined && rest !== null) {
      limb.foot.parent?.getWorldQuaternion(whole);
      limb.foot.quaternion.copy(
        whole.invert().multiply(stood.copy(turn).multiply(rest)),
      );
      limb.foot.updateWorldMatrix(false, true);
    }
    if (limbs.quad === true) {
      // On all fours, a foreleg to each side of the front of it.
      on.copy(feet[0]).addScaledVector(up, 0.02);
      bring(limbs.hands[side], on, knee.set(0, 0.2, 1).applyQuaternion(turn));
      continue;
    }
    const [wide, high, ahead] = hands[side];
    on.set(out * wide * tall, high * tall, ahead * tall)
      .applyQuaternion(turn)
      .add(at);
    if (side === 1 && grab !== null) on.copy(grab);
    elbow.set(out * 0.6, -0.7, -0.4).applyQuaternion(turn);
    bring(limbs.hands[side], on, elbow);
  }
}
