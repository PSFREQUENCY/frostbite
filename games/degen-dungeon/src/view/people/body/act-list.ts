import { type Act } from "./acts.ts";
import { brushL, leapL, mirrored, reelBack, reelOn } from "./tumbles.ts";
import { fallBack, fallOn } from "./falls.ts";
import type { Pose } from "./rig.ts";

// The acts by name, with those done over and over: a sign held up in both hands to the beat, a thing carried at the end of an arm, a cup or a
// telephone held in front, a board ridden and pushed along.
const hoist = (up: number, dip: number, tilt: number): Pose => ({
  "arm.frontL": 0.7 + up,
  "arm.frontR": 1.6 + up,
  "arm.sideL": -0.1,
  "arm.sideR": -0.12,
  "arm.twistL": -0.35,
  "arm.twistR": -0.35,
  elbowL: 1.55 - up * 0.6,
  elbowR: 1.05 - up * 0.8,
  "head.nod": -0.15,
  "head.tilt": tilt,
  "hips.roll": tilt * 0.5,
  indexL: 1.2,
  indexR: 1.2,
  kneeL: dip * 2,
  kneeR: dip * 2,
  "leg.frontL": dip,
  "leg.frontR": dip,
  "leg.sideL": 0.08,
  "leg.sideR": 0.08,
  middleL: 1.2,
  middleR: 1.2,
  pinkyL: 1.2,
  pinkyR: 1.2,
  ringL: 1.2,
  ringR: 1.2,
  "spine.side": -tilt * 0.6,
});
const hoisted: Act = {
  keys: [
    { at: 0, pose: hoist(-0.12, 0.3, 0.09) },
    { at: 0.25, pose: hoist(0.3, 0.02, 0.05) },
    { at: 0.5, pose: hoist(-0.12, 0.3, -0.09) },
    { at: 0.75, pose: hoist(0.3, 0.02, -0.05) },
    { at: 1, pose: hoist(-0.12, 0.3, 0.09) },
  ],
  loop: true,
};
// On a board, side on to the way it goes (`pose` faces ahead; the board is under them along the way): knees easy, arms out, eyes ahead.
const riding = (dip: number, sway: number): Pose => ({
  "arm.frontL": 0.35 + sway,
  "arm.frontR": 0.15 - sway,
  "arm.sideL": 0.75,
  "arm.sideR": 0.65,
  elbowL: 0.45,
  elbowR: 0.6,
  "head.turn": 1.05,
  kneeL: 0.62 + dip,
  kneeR: 0.7 + dip,
  "leg.frontL": 0.42 + dip * 0.5,
  "leg.frontR": 0.48 + dip * 0.5,
  "leg.sideL": 0.3,
  "leg.sideR": 0.32,
  ankleL: 0.2 + dip * 0.5,
  ankleR: 0.22 + dip * 0.5,
  "spine.bend": 0.32 + dip * 0.3,
  "spine.twist": 0.45,
});
const glide: Act = {
  keys: [
    { at: 0, pose: riding(0, 0.1), roll: 0.03, turn: -1.15 },
    { at: 1, pose: riding(0.16, -0.1), roll: -0.03, turn: -1.15 },
    { at: 2, pose: riding(0, 0.1), roll: 0.03, turn: -1.15 },
  ],
  loop: true,
};
// The back foot down behind the board and along the ground, and up again: the front leg bent under them, the arms swung against it.
const kick = (
  leg: number,
  knee: number,
  bend: number,
  swing: number,
): Pose => ({
  ankleL: bend * 0.55,
  ankleR: leg < 0 ? -0.5 : 0.1,
  "arm.frontL": -swing,
  "arm.frontR": swing,
  "arm.sideL": 0.3,
  "arm.sideR": 0.3,
  elbowL: 0.6,
  elbowR: 0.6,
  "head.nod": -0.25,
  kneeL: bend * 1.9,
  kneeR: knee,
  "leg.frontL": bend,
  "leg.frontR": leg,
  "leg.sideR": 0.12,
  "spine.bend": 0.35 + bend * 0.4,
});
const push: Act = {
  keys: [
    { at: 0, pose: kick(0.7, 0.95, 0.35, -0.5) },
    { at: 0.22, pose: kick(0.55, 0.35, 0.5, -0.3) },
    { at: 0.5, pose: kick(-0.55, 0.2, 0.42, 0.6) },
    { at: 0.72, pose: kick(-0.2, 0.95, 0.3, 0.3) },
    { at: 0.95, pose: kick(0.7, 0.95, 0.35, -0.5) },
  ],
  loop: true,
};
export const acts = {
  brushL,
  brushR: mirrored(brushL),
  fallBack,
  fallOn,
  glide,
  hoist: hoisted,
  leapL,
  leapR: mirrored(leapL),
  push,
  reelBack,
  reelOn,
} as const satisfies Readonly<Record<string, Act>>;
export type ActName = keyof typeof acts;
export const isAct = (name: string): name is ActName =>
  Object.hasOwn(acts, name);
