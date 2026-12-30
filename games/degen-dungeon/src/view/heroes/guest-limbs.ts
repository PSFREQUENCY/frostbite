import { type Object3D, Quaternion, Vector3 } from "three";

import type { Limbs } from "../holding.ts";
import type { Limb } from "./limbs.ts";

// A guest's arms and legs as limbs, on the skeleton they came with: the palm between the wrist and the knuckles, and a hand of five fingers
// that close round what it holds, joint by joint.
const sides = ["l", "r"] as const;
const fingers = ["index", "middle", "ring", "pinky"] as const;
const [knuckle, line] = [new Vector3(), new Vector3()];
const [roll, up] = [new Quaternion(), new Quaternion()];
const curl = new Vector3(0, 0, 1);

export function guestLimbs(bone: (name: string) => Object3D): Limbs {
  const hand = (side: "l" | "r"): Limb => ({
    end: (into) =>
      bone(`hand_${side}`)
        .getWorldPosition(into)
        .lerp(bone(`middle_01_${side}`).getWorldPosition(knuckle), 0.85),
    fore: bone(`lowerarm_${side}`),
    upper: bone(`upperarm_${side}`),
  });
  const foot = (side: "l" | "r"): Limb => ({
    end: (into) => bone(`foot_${side}`).getWorldPosition(into),
    foot: bone(`foot_${side}`),
    fore: bone(`calf_${side}`),
    upper: bone(`thigh_${side}`),
  });
  return {
    close(which, palm, part) {
      const side = sides[which];
      const wrist = bone(`hand_${side}`);
      // The palm comes down onto the grip, turning about the line of the forearm.
      bone(`lowerarm_${side}`).getWorldPosition(line);
      line.subVectors(wrist.getWorldPosition(knuckle), line).normalize();
      roll.setFromAxisAngle(
        line,
        (which === 0 ? 1 : -1) * palm * part * (Math.PI / 2),
      );
      wrist.getWorldQuaternion(up);
      roll.multiply(up);
      wrist.parent?.getWorldQuaternion(up);
      wrist.quaternion.copy(up.invert().multiply(roll));
      for (const finger of fingers)
        for (const [joint, bent] of [
          ["01", 1],
          ["02", 1.35],
          ["03", 0.8],
        ] as const)
          bone(`${finger}_${joint}_${side}`).quaternion.multiply(
            roll.setFromAxisAngle(curl, -bent * part),
          );
      bone(`thumb_02_${side}`).quaternion.multiply(
        roll.setFromAxisAngle(curl, -0.5 * part),
      );
      wrist.updateWorldMatrix(false, true);
    },
    feet: [foot("l"), foot("r")],
    hands: [hand("l"), hand("r")],
  };
}
