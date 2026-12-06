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
  const sleeve = (
    bones: Options["bones"],
    grow: Options["grow"],
  ): Options => ({ bones, grow, region: "sleeve" });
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
      sleeve([[`shoulder${s}`, 1]], { broad: 0.12, feminine: -0.1, muscle: 0.22 }),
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
    ball(along(elbow, 0.075 * arms), 0.058 * width, lower([[`elbow${s}`, 1]], 0.3)),
    capsule(along(elbow, 0.01 * arms), forearm, 0.051 * width, lower([[`elbow${s}`, 1]], 0.2)),
    capsule(forearm, along(wrist, -0.03 * arms), 0.041 * width, lower([[`forearm${s}`, 1]], 0.12)),
    ellipsoid(
      along(wrist, -0.045 * arms),
      v(0.046 * width, 0.02 * arms, 0.046 * width),
      { bones: [[`forearm${s}`, 1]], grow: { muscle: 0.1 }, region: "cuff", stiffness: 4 },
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
    v(x * side, y, z).multiplyScalar(hands).applyQuaternion(hand).add(wrist);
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

// The leg, from the hip to the toes: thighs, a kneepad, a calf and a boot; a feminine build also adds its chest here, side by side.
export function legOf(frame: Frame, s: "L" | "R"): Element[] {
  const { feet, legs, torso, width } = frame.proportions;
  const side = s === "L" ? 1 : -1;
  const pelvis = jointAt(frame, "pelvis");
  const chest = jointAt(frame, "chest");
  const hip = jointAt(frame, `hip${s}`);
  const knee = jointAt(frame, `knee${s}`);
  const ankle = jointAt(frame, `ankle${s}`);
  const toes = jointAt(frame, `toes${s}`);
  const thigh = knee.clone().sub(hip).normalize();
  const shin = ankle.clone().sub(knee).normalize();
  const alongThigh = new Quaternion().setFromUnitVectors(yAxis, thigh);
  const alongShin = new Quaternion().setFromUnitVectors(yAxis, shin);
  const of = (
    region: Options["region"],
    bones: Options["bones"],
    grow: Options["grow"] = {},
  ): Options => ({ bones, grow, region });
  const boot = (bones: Options["bones"]): Options => of("boots", bones);
  return [
    ellipsoid(
      pelvis.clone().add(v(0.068 * side * width, -0.085 * torso, -0.06 * width)),
      v(0.077 * width, 0.088 * torso, 0.072 * width),
      of(
        "trunks",
        [
          ["pelvis", 0.55],
          [`hip${s}`, 0.45],
        ],
        { belly: 0.1, broad: 0.12, feminine: 0.16, muscle: 0.08 },
      ),
    ),
    capsule(
      hip.clone().addScaledVector(thigh, 0.03 * legs),
      hip.clone().addScaledVector(thigh, 0.25 * legs),
      0.078 * width,
      of("thigh", [[`hip${s}`, 1]], { belly: 0.08, broad: 0.1, feminine: 0.08, muscle: 0.18 }),
    ),
    capsule(
      hip.clone().addScaledVector(thigh, 0.2 * legs),
      knee.clone().addScaledVector(thigh, -0.03 * legs),
      0.062 * width,
      of("thigh", [[`hip${s}`, 1]], { broad: 0.1, muscle: 0.16 }),
    ),
    ellipsoid(
      hip.clone().addScaledVector(thigh, 0.19 * legs).add(v(0, 0, 0.022 * width)),
      v(0.072 * width, 0.125 * legs, 0.07 * width),
      of("thigh", [[`hip${s}`, 1]], { broad: 0.08, feminine: 0.1, muscle: 0.32 }),
      alongThigh,
    ),
    ball(
      knee.clone().add(v(0, 0, 0.006 * width)),
      0.05 * width,
      of("thigh", [
        [`hip${s}`, 0.5],
        [`knee${s}`, 0.5],
      ]),
    ),
    ellipsoid(
      knee.clone().add(v(0, -0.012 * legs, 0.04 * width)),
      v(0.05 * width, 0.062 * legs, 0.03 * width),
      of("knee", [
        [`knee${s}`, 0.6],
        [`hip${s}`, 0.4],
      ]),
    ),
    capsule(
      knee,
      ankle.clone().addScaledVector(shin, -0.04 * legs),
      0.044 * width,
      of("shin", [[`knee${s}`, 1]]),
    ),
    ellipsoid(
      knee.clone().addScaledVector(shin, 0.13 * legs).add(v(0, 0, -0.03 * width)),
      v(0.047 * width, 0.1 * legs, 0.049 * width),
      of("shin", [[`knee${s}`, 1]], { broad: 0.1, muscle: 0.3 }),
      alongShin,
    ),
    capsule(
      knee.clone().addScaledVector(shin, 0.25 * legs),
      ankle,
      0.05 * width,
      boot([
        [`knee${s}`, 0.8],
        [`ankle${s}`, 0.2],
      ]),
    ),
    ball(
      ankle,
      0.04 * width,
      boot([
        [`knee${s}`, 0.5],
        [`ankle${s}`, 0.5],
      ]),
    ),
    ellipsoid(
      ankle.clone().add(v(0, -0.042 * feet, 0.04 * feet)),
      v(0.05 * feet, 0.042 * feet, 0.105 * feet),
      boot([[`ankle${s}`, 1]]),
    ),
    ellipsoid(
      toes.clone().add(v(0, -0.006 * feet, 0.035 * feet)),
      v(0.05 * feet, 0.03 * feet, 0.058 * feet),
      boot([[`toes${s}`, 1]]),
    ),
    ball(
      ankle.clone().add(v(0, -0.05 * feet, -0.035 * feet)),
      0.037 * feet,
      boot([[`ankle${s}`, 1]]),
    ),
    ellipsoid(
      chest.clone().add(v(0.056 * side * width, 0.03 * torso, 0.072 * width)),
      v(0.06 * width, 0.054 * torso, 0.052 * width),
      { bones: [["chest", 1]], only: "feminine", region: "chest" },
    ),
  ];
}
