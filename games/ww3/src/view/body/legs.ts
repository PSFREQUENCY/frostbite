import { Quaternion } from "three";

import type { Frame } from "./frame.ts";
import {
  ball,
  capsule,
  ellipsoid,
  jointAt,
  v,
  yAxis,
  type Element,
  type Options,
} from "./shape.ts";

// The clay wrestler's legs: thighs, kneepads, calves and boots, bound to the hip, knee and ankle.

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
      pelvis
        .clone()
        .add(v(0.068 * side * width, -0.085 * torso, -0.06 * width)),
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
      of("thigh", [[`hip${s}`, 1]], {
        belly: 0.08,
        broad: 0.1,
        feminine: 0.08,
        muscle: 0.18,
      }),
    ),
    capsule(
      hip.clone().addScaledVector(thigh, 0.2 * legs),
      knee.clone().addScaledVector(thigh, -0.03 * legs),
      0.062 * width,
      of("thigh", [[`hip${s}`, 1]], { broad: 0.1, muscle: 0.16 }),
    ),
    ellipsoid(
      hip
        .clone()
        .addScaledVector(thigh, 0.19 * legs)
        .add(v(0, 0, 0.022 * width)),
      v(0.072 * width, 0.125 * legs, 0.07 * width),
      of("thigh", [[`hip${s}`, 1]], {
        broad: 0.08,
        feminine: 0.1,
        muscle: 0.32,
      }),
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
      knee
        .clone()
        .addScaledVector(shin, 0.13 * legs)
        .add(v(0, 0, -0.03 * width)),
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
