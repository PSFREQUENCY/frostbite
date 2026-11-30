import { Matrix4, Quaternion, Vector3 } from "three";

import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";
import {
  ball,
  capsule,
  ellipsoid,
  ring,
  yAxis,
  type Element,
  type Grow,
  type Options,
  type Pass,
} from "./shape.ts";

// The limbs of the clay body: arms in sleeves bound 45 degrees out, hands with a palm, a thumb and four fingers in a finer pass of their
// own, and legs in trousers and boots.
// The arm, from the shoulder to the wrist, ending in a cuff.
export function armOf(frame: Frame, s: "L" | "R"): Element[] {
  const { arms, width } = frame.proportions;
  const p = (name: string): Vector3 =>
    (frame.position[at(name)] ?? new Vector3()).clone();
  const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
  const out: Element[] = [];
  const shoulder = p(`shoulder${s}`);
  const elbow = p(`elbow${s}`);
  const forearm = p(`forearm${s}`);
  const wrist = p(`wrist${s}`);
  const down = elbow.clone().sub(shoulder).normalize();
  const along = (from: Vector3, by: number): Vector3 =>
    from.clone().addScaledVector(down, by);
  out.push(
    ball(along(shoulder, 0.05 * arms), 0.046 * width, {
      bones: [
        [`shoulder${s}`, 0.5],
        [`clavicle${s}`, 0.5],
      ],
      grow: { broad: 0.12, feminine: -0.08 },
      region: "sleeve",
    }),
    capsule(
      along(shoulder, 0.03 * arms),
      along(elbow, -0.015 * arms),
      0.049 * width,
      {
        bones: [[`shoulder${s}`, 1]],
        grow: { broad: 0.16, feminine: -0.1 },
        region: "sleeve",
      },
    ),
    ball(elbow, 0.038 * width, {
      bones: [
        [`shoulder${s}`, 0.5],
        [`elbow${s}`, 0.5],
      ],
      region: "forearm",
    }),
    ball(along(elbow, 0.07 * arms), 0.04 * width, {
      bones: [[`elbow${s}`, 1]],
      grow: { broad: 0.12 },
      region: "forearm",
    }),
    capsule(along(elbow, 0.01 * arms), forearm, 0.04 * width, {
      bones: [[`elbow${s}`, 1]],
      region: "forearm",
    }),
    capsule(forearm, along(wrist, -0.03 * arms), 0.033 * width, {
      bones: [[`forearm${s}`, 1]],
      region: "forearm",
    }),
    ...ring(
      along(wrist, -0.035 * arms),
      down,
      v(0.031 * width, 0, 0.031 * width),
      14,
      0.0115 * width,
      { bones: [[`forearm${s}`, 1]], region: "cuff" },
    ),
  );
  return out;
}
// The hand: a palm, the muscle under the thumb, the thumb and four fingers of three bones each, bound to their joints.
export function handOf(frame: Frame, s: "L" | "R"): Element[] {
  const { arms, hands } = frame.proportions;
  const side = s === "L" ? 1 : -1;
  const p = (name: string): Vector3 =>
    (frame.position[at(name)] ?? new Vector3()).clone();
  const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
  const out: Element[] = [];
  const wrist = p(`wrist${s}`);
  const down = p(`elbow${s}`)
    .sub(p(`shoulder${s}`))
    .normalize();
  const along = (from: Vector3, by: number): Vector3 =>
    from.clone().addScaledVector(down, by);
  const turnOf = (name: string): Quaternion => {
    const turn = new Quaternion();
    (frame.world[at(name)] ?? new Matrix4()).decompose(
      new Vector3(),
      turn,
      new Vector3(),
    );
    return turn;
  };
  const pass: Pass = s === "L" ? "handL" : "handR";
  const hand = turnOf(`wrist${s}`);
  const local = (x: number, y: number, z: number): Vector3 =>
    v(x * side, y, z)
      .multiplyScalar(hands)
      .applyQuaternion(hand)
      .add(wrist);
  const skin = (bones: Options["bones"], stiffness = 3): Options => ({
    bones,
    pass,
    stiffness,
  });
  out.push(
    capsule(
      along(wrist, -0.05 * arms),
      wrist,
      0.026 * hands,
      skin([[`forearm${s}`, 1]]),
    ),
    ellipsoid(
      local(0.002, -0.05, 0),
      v(0.02, 0.052, 0.045).multiplyScalar(hands),
      skin([[`wrist${s}`, 1]]),
      hand,
    ),
    ellipsoid(
      local(-0.004, -0.03, 0.022),
      v(0.016, 0.026, 0.017).multiplyScalar(hands),
      skin([
        [`thumb1${s}`, 0.6],
        [`wrist${s}`, 0.4],
      ]),
      hand,
    ),
  );
  for (const [finger, radius] of [
    ["thumb", 0.0105],
    ["index", 0.0088],
    ["middle", 0.0092],
    ["ring", 0.0086],
    ["pinky", 0.0075],
  ] as const) {
    const knuckles = [1, 2, 3].map((joint) =>
      p(`${finger}${String(joint)}${s}`),
    );
    const [first, second, third] = knuckles;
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
// The leg, from the hip to the toes, in boots; a feminine build also adds its chest here, side by side.
export function legOf(frame: Frame, s: "L" | "R"): Element[] {
  const { feet, legs, torso, width } = frame.proportions;
  const side = s === "L" ? 1 : -1;
  const p = (name: string): Vector3 =>
    (frame.position[at(name)] ?? new Vector3()).clone();
  const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
  const out: Element[] = [];
  const pelvis = p("pelvis");
  const chest = p("chest");
  const hip = p(`hip${s}`);
  const knee = p(`knee${s}`);
  const ankle = p(`ankle${s}`);
  const toes = p(`toes${s}`);
  const thigh = knee.clone().sub(hip).normalize();
  const shin = ankle.clone().sub(knee).normalize();
  const alongThigh = new Quaternion().setFromUnitVectors(yAxis, thigh);
  const alongShin = new Quaternion().setFromUnitVectors(yAxis, shin);
  const trousers = (
    bones: Options["bones"],
    grow: Partial<Grow> = {},
  ): Options => ({ bones, grow, region: "trousers" });
  out.push(
    ellipsoid(
      pelvis
        .clone()
        .add(v(0.068 * side * width, -0.085 * torso, -0.06 * width)),
      v(0.075 * width, 0.085 * torso, 0.07 * width),
      trousers(
        [
          ["pelvis", 0.55],
          [`hip${s}`, 0.45],
        ],
        { broad: 0.15, feminine: 0.14 },
      ),
    ),
    capsule(
      hip.clone().addScaledVector(thigh, 0.03 * legs),
      hip.clone().addScaledVector(thigh, 0.25 * legs),
      0.075 * width,
      trousers([[`hip${s}`, 1]], { broad: 0.18, feminine: 0.08 }),
    ),
    capsule(
      hip.clone().addScaledVector(thigh, 0.2 * legs),
      knee.clone().addScaledVector(thigh, -0.03 * legs),
      0.06 * width,
      trousers([[`hip${s}`, 1]], { broad: 0.14 }),
    ),
    ellipsoid(
      hip
        .clone()
        .addScaledVector(thigh, 0.18 * legs)
        .add(v(0, 0, 0.02 * width)),
      v(0.07 * width, 0.12 * legs, 0.068 * width),
      trousers([[`hip${s}`, 1]], { broad: 0.16, feminine: 0.1 }),
      alongThigh,
    ),
    ball(
      knee.clone().add(v(0, 0, 0.008 * width)),
      0.05 * width,
      trousers([
        [`hip${s}`, 0.5],
        [`knee${s}`, 0.5],
      ]),
    ),
    capsule(
      knee,
      ankle.clone().addScaledVector(shin, -0.04 * legs),
      0.043 * width,
      { bones: [[`knee${s}`, 1]], region: "shin" },
    ),
    ellipsoid(
      knee
        .clone()
        .addScaledVector(shin, 0.13 * legs)
        .add(v(0, 0, -0.028 * width)),
      v(0.045 * width, 0.1 * legs, 0.047 * width),
      { bones: [[`knee${s}`, 1]], grow: { broad: 0.15 }, region: "shin" },
      alongShin,
    ),
    capsule(
      knee.clone().addScaledVector(shin, 0.27 * legs),
      ankle,
      0.047 * width,
      {
        bones: [
          [`knee${s}`, 0.8],
          [`ankle${s}`, 0.2],
        ],
        region: "boots",
      },
    ),
    ball(ankle, 0.036 * width, {
      bones: [
        [`knee${s}`, 0.5],
        [`ankle${s}`, 0.5],
      ],
      region: "boots",
    }),
    ellipsoid(
      ankle.clone().add(v(0, -0.042 * feet, 0.04 * feet)),
      v(0.046 * feet, 0.04 * feet, 0.1 * feet),
      { bones: [[`ankle${s}`, 1]], region: "boots" },
    ),
    ellipsoid(
      toes.clone().add(v(0, -0.006 * feet, 0.035 * feet)),
      v(0.046 * feet, 0.028 * feet, 0.055 * feet),
      { bones: [[`toes${s}`, 1]], region: "boots" },
    ),
    ball(ankle.clone().add(v(0, -0.05 * feet, -0.035 * feet)), 0.035 * feet, {
      bones: [[`ankle${s}`, 1]],
      region: "boots",
    }),
    ellipsoid(
      chest.clone().add(v(0.055 * side * width, 0.03 * torso, 0.07 * width)),
      v(0.058 * width, 0.052 * torso, 0.05 * width),
      { bones: [["chest", 1]], only: "feminine", region: "shirt" },
    ),
  );
  return out;
}
