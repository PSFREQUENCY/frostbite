import { Matrix4, Quaternion, Vector3 } from "three";

import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";
import {
  ball,
  capsule,
  ellipsoid,
  jointAt,
  v,
  yAxis,
  type Element,
  type Options,
  type Pass,
} from "./shape.ts";

// The limbs of the clay wrestler: big toon arms bound 45 degrees out, with deltoids, biceps and forearms that bulk up; hands with a
// palm, a thumb and four fingers in a finer pass of their own (so a fist reads); and legs with thighs, kneepads, calves and boots.

const turnOf = (frame: Frame, name: string): Quaternion => {
  const turn = new Quaternion();
  (frame.world[at(name)] ?? new Matrix4()).decompose(
    new Vector3(),
    turn,
    new Vector3(),
  );
  return turn;
};

export function armOf(frame: Frame, s: "L" | "R"): Element[] {
  const { arms, width } = frame.proportions;
  const shoulder = jointAt(frame, `shoulder${s}`);
  const elbow = jointAt(frame, `elbow${s}`);
  const forearm = jointAt(frame, `forearm${s}`);
  const wrist = jointAt(frame, `wrist${s}`);
  const down = elbow.clone().sub(shoulder).normalize();
  const along = (from: Vector3, by: number): Vector3 =>
    from.clone().addScaledVector(down, by);
  const upper = new Quaternion().setFromUnitVectors(yAxis, down);
  const sleeve = (bones: Options["bones"], grow: Options["grow"]): Options => ({
    bones,
    grow,
    region: "sleeve",
  });
  const lower = (bones: Options["bones"], muscle = 0): Options => ({
    bones,
    grow: { muscle },
    region: "forearm",
  });
  return [
    ball(
      along(shoulder, 0.045 * arms),
      0.066 * width,
      sleeve(
        [
          [`shoulder${s}`, 0.5],
          [`clavicle${s}`, 0.5],
        ],
        { broad: 0.14, feminine: -0.08, muscle: 0.3 },
      ),
    ),
    capsule(
      along(shoulder, 0.03 * arms),
      along(elbow, -0.015 * arms),
      0.06 * width,
      sleeve([[`shoulder${s}`, 1]], {
        broad: 0.12,
        feminine: -0.1,
        muscle: 0.22,
      }),
    ),
    ellipsoid(
      along(shoulder, 0.15 * arms).add(v(0, 0, 0.022 * width)),
      v(0.054 * width, 0.094 * arms, 0.056 * width),
      sleeve([[`shoulder${s}`, 1]], { feminine: -0.12, muscle: 0.45 }),
      upper,
    ),
    ball(
      elbow,
      0.047 * width,
      lower([
        [`shoulder${s}`, 0.5],
        [`elbow${s}`, 0.5],
      ]),
    ),
    ball(
      along(elbow, 0.075 * arms),
      0.058 * width,
      lower([[`elbow${s}`, 1]], 0.3),
    ),
    capsule(
      along(elbow, 0.01 * arms),
      forearm,
      0.051 * width,
      lower([[`elbow${s}`, 1]], 0.2),
    ),
    capsule(
      forearm,
      along(wrist, -0.03 * arms),
      0.041 * width,
      lower([[`forearm${s}`, 1]], 0.12),
    ),
    ellipsoid(
      along(wrist, -0.045 * arms),
      v(0.046 * width, 0.02 * arms, 0.046 * width),
      {
        bones: [[`forearm${s}`, 1]],
        grow: { muscle: 0.1 },
        region: "cuff",
        stiffness: 4,
      },
      upper,
    ),
  ];
}

// The hand: a palm, the muscle under the thumb, the thumb and four fingers of three bones each, bound to their joints.
export function handOf(frame: Frame, s: "L" | "R"): Element[] {
  const { arms, hands } = frame.proportions;
  const side = s === "L" ? 1 : -1;
  const wrist = jointAt(frame, `wrist${s}`);
  const down = jointAt(frame, `elbow${s}`)
    .sub(jointAt(frame, `shoulder${s}`))
    .normalize();
  const hand = turnOf(frame, `wrist${s}`);
  const local = (x: number, y: number, z: number): Vector3 =>
    v(x * side, y, z)
      .multiplyScalar(hands)
      .applyQuaternion(hand)
      .add(wrist);
  const pass: Pass = s === "L" ? "handL" : "handR";
  const skin = (bones: Options["bones"], stiffness = 3): Options => ({
    bones,
    pass,
    region: "hand",
    stiffness,
  });
  const out: Element[] = [
    capsule(
      wrist.clone().addScaledVector(down, -0.05 * arms),
      wrist,
      0.027 * hands,
      skin([[`forearm${s}`, 1]]),
    ),
    ellipsoid(
      local(0.002, -0.05, 0),
      v(0.022, 0.053, 0.047).multiplyScalar(hands),
      skin([[`wrist${s}`, 1]]),
      hand,
    ),
    ellipsoid(
      local(-0.004, -0.03, 0.022),
      v(0.017, 0.027, 0.018).multiplyScalar(hands),
      skin([
        [`thumb1${s}`, 0.6],
        [`wrist${s}`, 0.4],
      ]),
      hand,
    ),
  ];
  for (const [finger, radius] of [
    ["thumb", 0.011],
    ["index", 0.0095],
    ["middle", 0.0098],
    ["ring", 0.0092],
    ["pinky", 0.0082],
  ] as const) {
    const [first, second, third] = [1, 2, 3].map((joint) =>
      jointAt(frame, `${finger}${String(joint)}${s}`),
    );
    if (first === undefined || second === undefined || third === undefined)
      continue;
    const tip = third
      .clone()
      .addScaledVector(
        third.clone().sub(second).normalize(),
        (finger === "thumb" ? 0.024 : 0.02) * hands,
      );
    [first, second, third].forEach((from, index) => {
      const to = [second, third, tip][index] ?? tip;
      out.push(
        capsule(
          from,
          to,
          radius * hands * (1 - index * 0.06),
          skin([[`${finger}${String(index + 1)}${s}`, 1]], 6),
        ),
      );
    });
  }
  return out;
}
