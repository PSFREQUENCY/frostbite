import type { Pose } from "./rig.ts";

// The parts of a pose put together by hand: both arms, both legs, and the back with the head on it (radians, in the body's own words).
export const both = (name: string, value: number): Pose => ({
  [`${name}L`]: value,
  [`${name}R`]: value,
});
export const arms = (
  front: readonly [number, number],
  side: readonly [number, number],
  elbow: readonly [number, number],
): Pose => ({
  "arm.frontL": front[0],
  "arm.frontR": front[1],
  "arm.sideL": side[0],
  "arm.sideR": side[1],
  elbowL: elbow[0],
  elbowR: elbow[1],
});
export const legs = (
  front: readonly [number, number],
  knee: readonly [number, number],
  ankle: readonly [number, number] = [0, 0],
): Pose => ({
  ankleL: ankle[0],
  ankleR: ankle[1],
  kneeL: knee[0],
  kneeR: knee[1],
  "leg.frontL": front[0],
  "leg.frontR": front[1],
});
export const back = (spine: number, chest = 0, nod = 0, turn = 0): Pose => ({
  "chest.bend": chest,
  "head.nod": nod,
  "head.turn": turn,
  "spine.bend": spine,
});
export const stand: Pose = {
  ...arms([0.05, 0.05], [0.06, 0.06], [0.18, 0.18]),
  ...legs([0.02, -0.02], [0.05, 0.05]),
};
