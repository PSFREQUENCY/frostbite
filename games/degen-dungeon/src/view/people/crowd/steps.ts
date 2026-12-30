import {
  DataTexture,
  DataUtils,
  HalfFloatType,
  Matrix4,
  RGBAFormat,
  Vector3,
} from "three";

import { acts, isAct, type ActName } from "../body/act-list.ts";
import { lastsOf, perform } from "../body/acts.ts";
import { createFeet } from "../body/feet.ts";
import {
  balls,
  hinges,
  moveOf,
  newPosture,
  sample,
  type MoveName,
} from "../body/moves.ts";
import { bindingsOf, type PackedPerson } from "../body/people.ts";
import { applyPose, buildRig, type Pose } from "../body/rig.ts";
import { wear } from "../body/wear.ts";

// How a crowd moves (after the 3D people kit's crowd). All of it is drawn at once, so none of them has a skeleton: every step of every
// movement is worked out beforehand on the body it belongs to, thirty to the second, and laid in a picture (a row for each moment, three
// points across for each joint), and each of them only says which row they are in (`company.ts`).
const rate = 30;
export const jointNames: readonly string[] = [...balls, ...hinges];
// Hands loosely open.
const open: Pose = Object.fromEntries(
  (["index", "middle", "ring", "pinky"] as const).flatMap((finger) => [
    [`${finger}L`, 0.1],
    [`${finger}R`, 0.1],
  ]),
);

// A movement as it was recorded, or one put together by hand (`act-list.ts`).
export type Step = ActName | MoveName;
const secondsOf = (move: Step): number =>
  isAct(move) ? lastsOf(acts[move]) : moveOf(move).seconds;
const goesRound = (move: Step): boolean => !isAct(move) || "loop" in acts[move];

export interface Steps {
  // Where the palm of a hand is in a row, from where their feet are (metres): for whatever they hold.
  hand(row: number, side: "L" | "R", out: Vector3): Vector3;
  readonly picture: DataTexture;
  row(move: Step, seconds: number): number;
}
const palm = new Vector3(0, -0.085, 0.03);

export function stepsOf(person: PackedPerson, moves: readonly Step[]): Steps {
  const bindings = bindingsOf(person);
  const rig = buildRig(person.build, {
    bindings,
    legs: person.legs,
    offsets: person.offsets,
  });
  const legLength =
    rig.joint("kneeL").position.length() +
    rig.joint("ankleL").position.length();
  const joints = jointNames.map((name) => ({
    joint: rig.joint(name),
    toJoint: bindings.get(name) ?? new Matrix4(),
  }));
  const known = new Map<
    Step,
    { readonly from: number; readonly rows: number }
  >();
  let rows = 0;
  for (const move of moves) {
    const count = Math.max(1, Math.round(secondsOf(move) * rate));
    known.set(move, { from: rows, rows: count });
    rows += count;
  }
  const across = joints.length * 3;
  const points = new Uint16Array(across * rows * 4);
  const palms = new Float32Array(rows * 6);
  const held = new Vector3();
  const posture = newPosture();
  const matrix = new Matrix4();
  for (const move of moves) {
    const take = known.get(move) ?? { from: 0, rows: 1 };
    const feet = createFeet(rig);
    // A few steps before the first, for the feet to find the ground.
    for (let k = -8; k < take.rows; k += 1) {
      const seconds = ((k + take.rows) % take.rows) / rate;
      if (isAct(move)) {
        if (k >= 0) perform(rig, acts[move], seconds, open);
      } else {
        rig.root.position.set(0, 0, 0);
        rig.root.rotation.set(0, 0, 0);
        sample(move, seconds, posture);
        applyPose(rig, open);
        wear(
          rig,
          posture,
          { armL: 0, armR: 0, legs: 0, look: 0 },
          legLength,
          0.08,
        );
        feet({ drop: 0, dt: 1 / rate, ground: () => 0, own: 0, posture });
      }
      if (k < 0) continue;
      rig.root.updateMatrixWorld(true);
      (["wristL", "wristR"] as const).forEach((name, side) =>
        held
          .copy(palm)
          .applyMatrix4(rig.joint(name).matrixWorld)
          .toArray(palms, (take.from + k) * 6 + side * 3),
      );
      joints.forEach(({ joint, toJoint }, at) => {
        const { elements } = matrix.multiplyMatrices(
          joint.matrixWorld,
          toJoint,
        );
        const to = ((take.from + k) * across + at * 3) * 4;
        for (let line = 0; line < 3; line += 1)
          for (let c = 0; c < 4; c += 1)
            points[to + line * 4 + c] = DataUtils.toHalfFloat(
              elements[c * 4 + line] ?? 0,
            );
      });
    }
  }
  const picture = new DataTexture(
    points,
    across,
    rows,
    RGBAFormat,
    HalfFloatType,
  );
  picture.needsUpdate = true;
  return {
    hand: (row, side, out) =>
      out.fromArray(palms, row * 6 + (side === "L" ? 0 : 3)),
    picture,
    row(move, seconds) {
      const take = known.get(move);
      if (take === undefined) return 0;
      const now = Math.floor(seconds * rate);
      if (!goesRound(move))
        return take.from + Math.min(take.rows - 1, Math.max(0, now));
      const at = now % take.rows;
      return take.from + (at < 0 ? at + take.rows : at);
    },
  };
}

// Which of the joints that move each joint of a person goes with: the fingers with their hand, the jaw with the head.
export const danceJoint = (name: string): number => {
  const own = jointNames.indexOf(name);
  if (own >= 0) return own;
  const side = name.includes("L") ? "L" : "R";
  return /^(thumb|index|middle|ring|pinky)/u.test(name)
    ? jointNames.indexOf(`wrist${side}`)
    : jointNames.indexOf("head");
};
