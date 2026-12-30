import { Color, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";

import type { Gathered } from "./crowd-people.ts";
import { sharedKit, whole } from "./kit/kit.ts";

// The shopping bags people carry: each hangs by its handles from its owner's hand, wherever the hand is, swinging as they walk, flying
// up as they stagger, and resting on the ground with them when they are down on it.
export interface Bags {
  readonly mesh: InstancedMesh;
  // In the right hand of whoever was just added to a crowd, who stands on `floor` (metres) and is turned `turn`.
  put(
    index: number,
    holder: Pick<Gathered, "hand">,
    floor: number,
    turn: number,
  ): void;
  settle(): void;
}
const papers = ["#d84a86", "#e8b23a", "#2fa58a", "#c9a878", "#f1ece0"];
// How far the bag's bottom is under its handles (metres).
const deep = 0.41;
const matrix = new Matrix4();
const spin = new Quaternion();
const held = new Vector3();
const up = new Vector3(0, 1, 0);
const one = new Vector3(1, 1, 1);
const paint = new Color();

export function buildBags(most: number): Bags {
  const mesh = new InstancedMesh(whole("bag"), sharedKit().solid, most);
  mesh.name = "carried-bags";
  // Their owners are all over the city, so no one bounding sphere holds them.
  mesh.frustumCulled = false;
  let drawn = 0;
  return {
    mesh,
    put(index, holder, floor, turn) {
      if (drawn >= most) return;
      holder.hand("R", held);
      held.y = Math.max(held.y - 0.05, floor + deep);
      mesh.setMatrixAt(
        drawn,
        matrix.compose(
          held,
          spin.setFromAxisAngle(up, turn + Math.PI / 2),
          one,
        ),
      );
      mesh.setColorAt(
        drawn,
        paint.set(papers[index % papers.length] ?? "#ffd166"),
      );
      drawn += 1;
    },
    settle() {
      mesh.count = drawn;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      drawn = 0;
    },
  };
}
