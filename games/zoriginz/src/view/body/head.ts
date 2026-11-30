import { Vector3 } from "three";

import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";
import {
  ball,
  capsule,
  ellipsoid,
  type Element,
  type Options,
} from "./shape.ts";

// The head, in a finer pass: the skull, the face and its sockets, the nose, the jaw (which opens), the ears and the neck under them.
export function headOf(frame: Frame): Element[] {
  const { head, torso, width } = frame.proportions;
  const p = (name: string): Vector3 =>
    (frame.position[at(name)] ?? new Vector3()).clone();
  const top = p("head");
  const neck = p("neck");
  const h = (x: number, y: number, z: number): Vector3 =>
    top.clone().add(new Vector3(x, y, z).multiplyScalar(head));
  const r = (x: number, y: number, z: number): Vector3 =>
    new Vector3(x, y, z).multiplyScalar(head);
  const of = (
    bones: Options["bones"],
    extra: Partial<Options> = {},
  ): Options => ({ bones, pass: "head", ...extra });
  const throat = 0.058 * (width + head) * 0.5;
  const parts: Element[] = [
    capsule(
      neck.clone().add(new Vector3(0, -0.045 * torso, -0.012)),
      neck.clone().add(new Vector3(0, 0.035 * torso, -0.008)),
      throat,
      of([
        ["neck", 0.8],
        ["chest", 0.2],
      ]),
    ),
    capsule(
      neck.clone().add(new Vector3(0, 0.03 * torso, -0.008)),
      h(0, 0.02, -0.004),
      throat,
      of([
        ["head", 0.5],
        ["neck", 0.5],
      ]),
    ),
    ellipsoid(h(0, 0.105, -0.002), r(0.075, 0.095, 0.1), of([["head", 1]])),
    ellipsoid(h(0, 0.065, -0.05), r(0.064, 0.06, 0.055), of([["head", 1]])),
    ellipsoid(h(0, 0.055, 0.03), r(0.064, 0.07, 0.06), of([["head", 1]])),
    ellipsoid(h(0, 0.098, 0.078), r(0.05, 0.01, 0.013), of([["head", 1]])),
    capsule(
      h(0, 0.085, 0.09),
      h(0, 0.055, 0.106),
      0.0085 * head,
      of([["head", 1]]),
    ),
    ball(h(0, 0.05, 0.106), 0.0145 * head, of([["head", 1]])),
    ellipsoid(
      h(0, 0.03, 0.07),
      r(0.034, 0.022, 0.024),
      of([
        ["head", 0.6],
        ["jaw", 0.4],
      ]),
    ),
    ellipsoid(h(0, -0.004, 0.066), r(0.028, 0.02, 0.022), of([["jaw", 1]])),
  ];
  for (const side of [1, -1]) {
    const s = side > 0 ? "L" : "R";
    const eye = p(`eye${s}`);
    parts.push(
      ball(h(0.045 * side, 0.06, 0.06), 0.02 * head, of([["head", 1]])),
      ball(
        eye.clone().add(r(0, 0.002, 0.012)),
        0.015 * head,
        of([["head", 1]], { negative: true }),
      ),
      ball(h(0.013 * side, 0.045, 0.097), 0.0105 * head, of([["head", 1]])),
      capsule(
        h(0.058 * side, 0.035, 0),
        h(0.022 * side, 0, 0.062),
        0.015 * head,
        of([
          ["jaw", 0.7],
          ["head", 0.3],
        ]),
      ),
      ellipsoid(
        h(0.077 * side, 0.068, -0.004),
        r(0.01, 0.025, 0.016),
        of([["head", 1]]),
      ),
    );
  }
  return parts;
}
