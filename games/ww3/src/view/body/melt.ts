import { Vector3 } from "three";

import { contribution, fieldAt, settle, slopeAt, type Form } from "./field.ts";
import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";
import { boxOf, extract, sample } from "./nets.ts";
import { regions, type Pass } from "./shape.ts";

// Melting a body's clay into one mesh (`base.ts` keeps what is melted): the field of its forms sampled on a grid, the surface pulled out
// with each vertex's joints, regions and how shut-in it is, and how far each vertex moves to reach another build's skin.

// The size of a grid cell for each pass, in metres, at full detail.
const cells: Readonly<Record<Pass, number>> = {
  body: 0.011,
  handL: 0.0045,
  handR: 0.0045,
  head: 0.0058,
};

export interface Built {
  readonly blend: number[];
  readonly normals: number[];
  readonly occlusion: number[];
  readonly positions: number[];
  readonly regions: number[];
  readonly skinIndex: number[];
  readonly skinWeight: number[];
  readonly triangles: number[];
}

export const empty = (): Built => ({
  blend: [],
  normals: [],
  occlusion: [],
  positions: [],
  regions: [],
  skinIndex: [],
  skinWeight: [],
  triangles: [],
});

function nearOf(forms: readonly Form[], p: Vector3, margin: number): Form[] {
  return forms.filter(
    (form) =>
      p.x >= form.min[0] - margin &&
      p.y >= form.min[1] - margin &&
      p.z >= form.min[2] - margin &&
      p.x <= form.max[0] + margin &&
      p.y <= form.max[1] + margin &&
      p.z <= form.max[2] + margin,
  );
}

export function melt(
  forms: readonly Form[],
  pass: Pass,
  frame: Frame,
  detail: number,
  into: Built,
): void {
  const { hands, head, torso, width } = frame.proportions;
  const scale = pass === "head" ? head : pass === "body" ? width : hands;
  const floor =
    pass === "head"
      ? (frame.position[at("neck")]?.y ?? 0) - 0.04 * torso
      : -Infinity;
  const grid = sample(
    forms,
    boxOf(forms, { min: [-Infinity, floor, -Infinity] }),
    cells[pass] * scale * detail,
  );
  const net = extract(grid);
  const offset = into.positions.length / 3;
  const p = new Vector3();
  const bones = new Map<number, number>();
  const shares = new Map<number, number>();
  for (let index = 0; index < net.positions.length; index += 3) {
    p.fromArray(net.positions, index);
    const near = nearOf(forms, p, 0.05);
    settle(near, p, 2, grid.h);
    const normal = slopeAt(near, p).normalize().negate();
    bones.clear();
    shares.clear();
    for (const form of near) {
      const share = Math.max(0, contribution(form, p.x, p.y, p.z));
      if (share <= 0) continue;
      for (const [bone, weight] of form.element.bones)
        bones.set(bone, (bones.get(bone) ?? 0) + share * weight);
      const region = regions.indexOf(form.element.region);
      shares.set(region, (shares.get(region) ?? 0) + share ** 4);
    }
    if (bones.size === 0) bones.set(near[0]?.element.bones[0]?.[0] ?? 0, 1);
    const strongest = [...bones].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = strongest.reduce((sum, [, weight]) => sum + weight, 0) || 1;
    const ranked = [...shares].sort((a, b) => b[1] - a[1]);
    const [first = [0, 1], second = first] = ranked;
    // Shut-in-ness: how much of the field is still there a little way out from the skin, as in an armpit or under the chin.
    const out = fieldAt(
      forms,
      p.x + normal.x * 0.025,
      p.y + normal.y * 0.025,
      p.z + normal.z * 0.025,
    );
    into.positions.push(p.x, p.y, p.z);
    into.normals.push(normal.x, normal.y, normal.z);
    into.skinIndex.push(
      ...[0, 1, 2, 3].map((slot) => strongest[slot]?.[0] ?? 0),
    );
    into.skinWeight.push(
      ...[0, 1, 2, 3].map((slot) => (strongest[slot]?.[1] ?? 0) / total),
    );
    into.regions.push(first[0], second[0]);
    into.blend.push(second[1] / (first[1] + second[1]));
    into.occlusion.push(
      Math.min(1, Math.max(0.5, 1 - Math.max(0, out + 0.6) * 0.85)),
    );
  }
  for (const vertex of net.triangles) into.triangles.push(vertex + offset);
}

// How far each vertex moves along its normal to reach the skin of another build of the same body.
export function morph(
  built: Built,
  from: number,
  to: number,
  forms: readonly Form[],
  into: Float32Array,
): void {
  const p = new Vector3();
  const n = new Vector3();
  const q = new Vector3();
  for (let index = from; index < to; index += 3) {
    p.fromArray(built.positions, index);
    n.fromArray(built.normals, index);
    const near = nearOf(forms, p, 0.1);
    let t = 0;
    for (let step = 0; step < 3; step += 1) {
      q.copy(p).addScaledVector(n, t);
      const value = fieldAt(near, q.x, q.y, q.z);
      const slope = slopeAt(near, q).dot(n);
      if (Math.abs(slope) < 1e-9) break;
      t = Math.min(0.09, Math.max(-0.06, t - value / slope));
    }
    into.set([n.x * t, n.y * t, n.z * t], index);
  }
}
