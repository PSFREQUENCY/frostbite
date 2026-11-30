import { BufferAttribute, BufferGeometry, Vector3 } from "three";

import {
  compile,
  contribution,
  fieldAt,
  grown,
  settle,
  slopeAt,
  type Form,
} from "./field.ts";
import { adult, child, frameOf, type Frame } from "./frame.ts";
import { at } from "./joints.ts";
import { boxOf, extract, sample } from "./nets.ts";
import { regions, shapeOf, type Element, type Pass } from "./shape.ts";

// A body's mesh, melted once from the clay and shared by every person of that build: positions, normals, the joints each vertex follows,
// which two garments (or skin) colour it and how they blend, how shut-in it is (for soft shadows in folds), and how far each vertex
// moves for a broad and for a feminine build. The four passes (body, head, two hands) are melted at their own fineness and joined.
export interface Base {
  readonly frame: Frame;
  readonly geometry: BufferGeometry;
}

export type Kind = "adult" | "child";

// The size of a grid cell for each pass, in metres, at full detail.
const cells: Readonly<Record<Pass, number>> = {
  body: 0.011,
  handL: 0.004,
  handR: 0.004,
  head: 0.0055,
};

interface Built {
  readonly blend: number[];
  readonly normals: number[];
  readonly occlusion: number[];
  readonly positions: number[];
  readonly regions: number[];
  readonly skinIndex: number[];
  readonly skinWeight: number[];
  readonly triangles: number[];
}

// The elements whose reach comes within `margin` of a point: the only ones that can matter near it.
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

function nearest(forms: readonly Form[], p: Vector3): Form | undefined {
  let best: Form | undefined;
  let distance = Infinity;
  for (const form of forms) {
    const d =
      (form.centre[0] - p.x) ** 2 +
      (form.centre[1] - p.y) ** 2 +
      (form.centre[2] - p.z) ** 2;
    if (d < distance && !form.element.negative) [best, distance] = [form, d];
  }
  return best;
}

function melt(
  forms: readonly Form[],
  pass: Pass,
  frame: Frame,
  detail: number,
  into: Built,
): number {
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
    // A vertex no element reaches (rare, at a pass's cut edge) follows the nearest element's joints.
    if (bones.size === 0)
      for (const [bone, weight] of nearest(forms, p)?.element.bones ?? [
        [0, 1] as const,
      ])
        bones.set(bone, weight);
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
      Math.min(1, Math.max(0.45, 1 - Math.max(0, out + 0.6) * 0.9)),
    );
  }
  for (const vertex of net.triangles) into.triangles.push(vertex + offset);
  return net.positions.length / 3;
}

// How far each vertex moves along its normal to reach the skin of another build of the same body.
function morph(
  positions: readonly number[],
  normals: readonly number[],
  forms: readonly Form[],
): Float32Array {
  const deltas = new Float32Array(positions.length);
  const p = new Vector3();
  const n = new Vector3();
  for (let index = 0; index < positions.length; index += 3) {
    p.fromArray(positions, index);
    n.fromArray(normals, index);
    let t = 0;
    for (let step = 0; step < 3; step += 1) {
      const value = fieldAt(forms, p.x + n.x * t, p.y + n.y * t, p.z + n.z * t);
      const slope = slopeAt(
        forms,
        new Vector3(p.x + n.x * t, p.y + n.y * t, p.z + n.z * t),
      ).dot(n);
      if (Math.abs(slope) < 1e-9) break;
      t = Math.min(0.05, Math.max(-0.05, t - value / slope));
    }
    deltas.set([n.x * t, n.y * t, n.z * t], index);
  }
  return deltas;
}

export function createBase(kind: Kind, detail = 1): Base {
  const frame = frameOf(kind === "adult" ? adult : child);
  const shape = shapeOf(frame);
  const built: Built = {
    blend: [],
    normals: [],
    occlusion: [],
    positions: [],
    regions: [],
    skinIndex: [],
    skinWeight: [],
    triangles: [],
  };
  const passes: readonly Pass[] = ["body", "head", "handL", "handR"];
  const formsOf = (elements: readonly Element[], pass: Pass): Form[] =>
    elements.filter((one) => one.pass === pass).map(compile);
  const plain = grown(shape, { broad: 0, feminine: 0 });
  const counts = passes.map((pass) =>
    melt(formsOf(plain, pass), pass, frame, detail, built),
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(built.positions), 3),
  );
  geometry.setAttribute(
    "normal",
    new BufferAttribute(new Float32Array(built.normals), 3),
  );
  geometry.setAttribute(
    "skinIndex",
    new BufferAttribute(new Uint16Array(built.skinIndex), 4),
  );
  geometry.setAttribute(
    "skinWeight",
    new BufferAttribute(new Float32Array(built.skinWeight), 4),
  );
  geometry.setAttribute(
    "region",
    new BufferAttribute(new Uint8Array(built.regions), 2),
  );
  geometry.setAttribute(
    "blend",
    new BufferAttribute(new Float32Array(built.blend), 1),
  );
  geometry.setAttribute(
    "occlusion",
    new BufferAttribute(new Float32Array(built.occlusion), 1),
  );
  const count = built.positions.length / 3;
  geometry.setIndex(
    new BufferAttribute(
      count > 65_535
        ? new Uint32Array(built.triangles)
        : new Uint16Array(built.triangles),
      1,
    ),
  );
  if (kind === "adult") {
    // Each pass's vertices move within their own pass's clay, so a hand never reaches for the body's skin.
    const builds = [
      { broad: 1, feminine: 0 },
      { broad: 0, feminine: 1 },
    ];
    const targets = builds.map((build) => {
      const deltas = new Float32Array(built.positions.length);
      let from = 0;
      for (const [index, pass] of passes.entries()) {
        const forms = formsOf(grown(shape, build), pass);
        const size = (counts[index] ?? 0) * 3;
        deltas.set(
          morph(
            built.positions.slice(from, from + size),
            built.normals.slice(from, from + size),
            forms,
          ),
          from,
        );
        from += size;
      }
      return new BufferAttribute(deltas, 3);
    });
    geometry.morphAttributes["position"] = targets;
    geometry.morphTargetsRelative = true;
  }
  geometry.computeBoundingSphere();
  return { frame, geometry };
}
