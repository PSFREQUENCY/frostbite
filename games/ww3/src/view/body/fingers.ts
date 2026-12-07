import { CapsuleGeometry, Quaternion, Vector3 } from "three";

import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";
import type { Built } from "./melt.ts";
import { jointAt, regions } from "./shape.ts";

// The fingers and thumbs, as rigid rounded segments rather than melted clay: each bone of each finger is a capsule bound wholly to its
// own joint, so a fist curls them cleanly instead of stretching the skin between them into spikes. They join the body's mesh (one
// draw, the same clay and ink), coloured as hand.

export interface Segment {
  readonly from: Vector3;
  readonly to: Vector3;
  readonly radius: number;
  readonly bone: number;
}

const fingers = [
  ["thumb", 0.0125, 0.026],
  ["index", 0.0108, 0.021],
  ["middle", 0.0112, 0.022],
  ["ring", 0.0105, 0.021],
  ["pinky", 0.0094, 0.018],
] as const;

export function fingersOf(frame: Frame, s: "L" | "R"): Segment[] {
  const { hands } = frame.proportions;
  const out: Segment[] = [];
  for (const [finger, radius, tipLength] of fingers) {
    const names = [1, 2, 3].map((joint) => `${finger}${String(joint)}${s}`);
    const [first, second, third] = names.map((name) => jointAt(frame, name));
    if (first === undefined || second === undefined || third === undefined)
      continue;
    const tip = third
      .clone()
      .addScaledVector(
        third.clone().sub(second).normalize(),
        tipLength * hands,
      );
    [first, second, third].forEach((from, index) => {
      out.push({
        bone: at(names[index] ?? ""),
        from,
        radius: radius * hands * (1 - index * 0.08),
        to: [second, third, tip][index] ?? tip,
      });
    });
  }
  return out;
}

const up = new Vector3(0, 1, 0);

// Adds the segments to a melted mesh, each vertex following only its own joint.
export function rigidInto(
  segments: readonly Segment[],
  detail: number,
  into: Built,
): void {
  const hand = regions.indexOf("hand");
  const radial = detail <= 1 ? 10 : 7;
  const turn = new Quaternion();
  const p = new Vector3();
  const n = new Vector3();
  for (const { bone, from, radius, to } of segments) {
    const along = to.clone().sub(from);
    const length = Math.max(0.001, along.length());
    const geometry = new CapsuleGeometry(radius, length, 3, radial);
    turn.setFromUnitVectors(up, along.normalize());
    const middle = from.clone().lerp(to, 0.5);
    const positions = geometry.getAttribute("position");
    const normals = geometry.getAttribute("normal");
    const offset = into.positions.length / 3;
    for (let index = 0; index < positions.count; index += 1) {
      p.fromBufferAttribute(positions, index).applyQuaternion(turn);
      p.add(middle);
      n.fromBufferAttribute(normals, index).applyQuaternion(turn);
      into.positions.push(p.x, p.y, p.z);
      into.normals.push(n.x, n.y, n.z);
      into.skinIndex.push(bone, 0, 0, 0);
      into.skinWeight.push(1, 0, 0, 0);
      into.regions.push(hand, hand);
      into.blend.push(0);
      into.occlusion.push(1);
    }
    const index = geometry.getIndex();
    if (index !== null)
      for (let at = 0; at < index.count; at += 1)
        into.triangles.push(index.getX(at) + offset);
    geometry.dispose();
  }
}
