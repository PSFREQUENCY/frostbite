import { Vector3 } from "three";

import type { Limbs } from "../holding.ts";
import type { Figure } from "./figure.ts";
import type { Limb } from "./limbs.ts";
import { shapeOf } from "./shape.ts";

// A sculpted hero's arms and legs as limbs. They have no bones in their hands, so the palm is found on the skin: the middle of what is
// furthest out on the forearm (or on the whole arm, where it is one bone).
function palmOf(figure: Figure, bone: string): Vector3 {
  const { bones } = figure.skinned.skeleton;
  const which = bones.findIndex(({ name }) => name === bone);
  const shape = shapeOf(figure.name);
  const [at, on, hold] = ["position", "skinIndex", "skinWeight"].map((name) =>
    shape.getAttribute(name),
  );
  const joint = figure.bone(bone).getWorldPosition(new Vector3());
  const far: { readonly from: Vector3; readonly out: number }[] = [];
  if (at !== undefined && on !== undefined && hold !== undefined)
    for (let k = 0; k < at.count; k += 1) {
      const mine =
        (on.getX(k) === which && hold.getX(k) > 0.6) ||
        (on.getY(k) === which && hold.getY(k) > 0.6);
      if (!mine) continue;
      const from = new Vector3().fromBufferAttribute(at, k).sub(joint);
      far.push({ from, out: from.length() });
    }
  const most = Math.max(0, ...far.map(({ out }) => out));
  const ends = far.filter(({ out }) => out > most * 0.72);
  const palm = new Vector3();
  for (const { from } of ends) palm.add(from);
  return ends.length === 0 ? palm : palm.divideScalar(ends.length);
}
export function limbsOf(figure: Figure, quad: boolean): Limbs {
  const hand = (side: "L" | "R"): Limb => {
    const [arm, below] = quad
      ? [`fleg.${side}`, `fshin.${side}`]
      : [`arm.${side}`, `fore.${side}`];
    const fore = figure.has(below) ? figure.bone(below) : null;
    const held = fore ?? figure.bone(arm);
    const palm = palmOf(figure, fore === null ? arm : below);
    return {
      end: (into) => held.localToWorld(into.copy(palm)),
      fore,
      upper: figure.bone(arm),
    };
  };
  const foot = (side: "L" | "R"): Limb => {
    const [thigh, shin, ankle] = quad
      ? [`bleg.${side}`, `bshin.${side}`, `bfoot.${side}`]
      : [`leg.${side}`, `shin.${side}`, `foot.${side}`];
    const end = figure.bone(ankle);
    return {
      end: (into) => end.getWorldPosition(into),
      foot: end,
      fore: figure.bone(shin),
      upper: figure.bone(thigh),
    };
  };
  return {
    feet: [foot("L"), foot("R")],
    hands: [hand("L"), hand("R")],
    quad,
  };
}
