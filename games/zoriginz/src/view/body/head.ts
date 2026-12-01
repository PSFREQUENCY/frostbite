import { Vector3 } from "three";

import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";
import { capsule, type Element, type Options } from "./shape.ts";

// The neck, in a finer pass, from the collar up into the head joint. The head itself is sculpted, painted and set on the joint (face.ts).
export function headOf(frame: Frame): Element[] {
  const { head, torso, width } = frame.proportions;
  const p = (name: string): Vector3 =>
    (frame.position[at(name)] ?? new Vector3()).clone();
  const top = p("head");
  const neck = p("neck");
  const of = (bones: Options["bones"]): Options => ({ bones, pass: "head" });
  const throat = 0.058 * (width + head) * 0.5;
  return [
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
      top.clone().add(new Vector3(0, 0.02 * head, -0.004 * head)),
      throat,
      of([
        ["head", 0.5],
        ["neck", 0.5],
      ]),
    ),
  ];
}
