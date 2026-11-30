import { Vector3 } from "three";

import type { Body } from "./build.ts";
import { reach } from "./ik.ts";
import { at } from "./joints.ts";

// Sets both feet on the ground where they stand: each ankle reaches to the ground's height under it (plus any lift of its step), and
// the hips sink by as much as the lower foot needs. Returns that sink, for the next frame.
export function settleFeet(
  body: Body,
  ground: (x: number, z: number) => number,
): number {
  const { bones, frame, group } = body;
  const ankleHeight = (frame.position[at("ankleL")]?.y ?? 0.08) * group.scale.y;
  const rootY = group.position.y;
  const p = new Vector3();
  let lowest = 0;
  for (const side of ["L", "R"] as const) {
    const [hip, knee, ankle] = [
      bones[at(`hip${side}`)],
      bones[at(`knee${side}`)],
      bones[at(`ankle${side}`)],
    ];
    if (hip === undefined || knee === undefined || ankle === undefined)
      continue;
    ankle.getWorldPosition(p);
    const floor = ground(p.x, p.z);
    const lift = Math.max(0, p.y - rootY - ankleHeight);
    lowest = Math.min(lowest, floor - rootY);
    reach(
      hip,
      knee,
      ankle,
      new Vector3(p.x, floor + ankleHeight + lift, p.z),
      1,
    );
  }
  return Math.min(0.25, -lowest / group.scale.y);
}
