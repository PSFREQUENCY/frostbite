import { BufferAttribute, BufferGeometry, Vector3 } from "three";

import type { Species } from "../../roster/looks.ts";
import {
  compile,
  contribution,
  fieldAt,
  grown,
  settle,
  slopeAt,
  type Form,
} from "./field.ts";
import { frameOf, toon, type Frame } from "./frame.ts";
import { headOf, type HeadPlan } from "./heads.ts";
import { at } from "./joints.ts";
import { armOf, handOf, legOf } from "./limbs.ts";
import { boxOf, extract, sample } from "./nets.ts";
import {
  grows,
  plain,
  regions,
  torsoOf,
  type Element,
  type Pass,
} from "./shape.ts";

// A wrestler's mesh, melted from the clay: the body and hands once (shared by everyone, with a morph for each build: broad, feminine,
// muscle, belly) and the head once a species. Each vertex keeps the joints it follows, the two regions that colour it and how they
// blend, and how shut-in it is (for soft shadows in folds). Melting happens the first time a build is asked for and is kept after.
export interface Base {
  readonly frame: Frame;
  readonly geometry: BufferGeometry;
  readonly plan: HeadPlan;
}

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

// The size of a grid cell for each pass, in metres, at full detail.
const cells: Readonly<Record<Pass, number>> = {
  body: 0.011,
  handL: 0.0045,
  handR: 0.0045,
  head: 0.0058,
};

let sharedFrame: Frame | null = null;
export function wrestlerFrame(): Frame {
  sharedFrame ??= frameOf(toon);
  return sharedFrame;
}

const empty = (): Built => ({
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

function melt(forms: readonly Form[], pass: Pass, frame: Frame, detail: number, into: Built): void {
  const { hands, head, torso, width } = frame.proportions;
  const scale = pass === "head" ? head : pass === "body" ? width : hands;
  const floor = pass === "head" ? (frame.position[at("neck")]?.y ?? 0) - 0.04 * torso : -Infinity;
  const grid = sample(forms, boxOf(forms, { min: [-Infinity, floor, -Infinity] }), cells[pass] * scale * detail);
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
      for (const [bone, weight] of form.element.bones) bones.set(bone, (bones.get(bone) ?? 0) + share * weight);
      const region = regions.indexOf(form.element.region);
      shares.set(region, (shares.get(region) ?? 0) + share ** 4);
    }
    if (bones.size === 0) bones.set(near[0]?.element.bones[0]?.[0] ?? 0, 1);
    const strongest = [...bones].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = strongest.reduce((sum, [, weight]) => sum + weight, 0) || 1;
    const ranked = [...shares].sort((a, b) => b[1] - a[1]);
    const [first = [0, 1], second = first] = ranked;
    // Shut-in-ness: how much of the field is still there a little way out from the skin, as in an armpit or under the chin.
    const out = fieldAt(forms, p.x + normal.x * 0.025, p.y + normal.y * 0.025, p.z + normal.z * 0.025);
    into.positions.push(p.x, p.y, p.z);
    into.normals.push(normal.x, normal.y, normal.z);
    into.skinIndex.push(...[0, 1, 2, 3].map((slot) => strongest[slot]?.[0] ?? 0));
    into.skinWeight.push(...[0, 1, 2, 3].map((slot) => (strongest[slot]?.[1] ?? 0) / total));
    into.regions.push(first[0], second[0]);
    into.blend.push(second[1] / (first[1] + second[1]));
    into.occlusion.push(Math.min(1, Math.max(0.5, 1 - Math.max(0, out + 0.6) * 0.85)));
  }
  for (const vertex of net.triangles) into.triangles.push(vertex + offset);
}

// How far each vertex moves along its normal to reach the skin of another build of the same body.
function morph(built: Built, from: number, to: number, forms: readonly Form[], into: Float32Array): void {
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

interface Melted {
  readonly built: Built;
  readonly deltas: readonly Float32Array[];
}

const bodies = new Map<number, Melted>();
const heads = new Map<string, Built>();
const bases = new Map<string, Base>();

function bodyOf(detail: number): Melted {
  const kept = bodies.get(detail);
  if (kept !== undefined) return kept;
  const frame = wrestlerFrame();
  const shape: Element[] = [...torsoOf(frame)];
  for (const side of ["L", "R"] as const) shape.push(...armOf(frame, side), ...handOf(frame, side), ...legOf(frame, side));
  const passes: readonly Pass[] = ["body", "handL", "handR"];
  const formsOf = (elements: readonly Element[], pass: Pass): Form[] =>
    elements.filter((one) => one.pass === pass).map(compile);
  const built = empty();
  const ends = passes.map((pass) => {
    melt(formsOf(grown(shape, plain), pass), pass, frame, detail, built);
    return built.positions.length;
  });
  // Each pass's vertices move within their own pass's clay, so a hand never reaches for the body's skin.
  const deltas = grows.map((name) => {
    const into = new Float32Array(built.positions.length);
    const build = { ...plain, [name]: 1 };
    let start = 0;
    passes.forEach((pass, index) => {
      const end = ends[index] ?? start;
      morph(built, start, end, formsOf(grown(shape, build), pass), into);
      start = end;
    });
    return into;
  });
  const made = { built, deltas };
  bodies.set(detail, made);
  return made;
}

function headBuilt(species: Species, detail: number): Built {
  const key = `${species}:${String(detail)}`;
  const kept = heads.get(key);
  if (kept !== undefined) return kept;
  const frame = wrestlerFrame();
  const built = empty();
  melt(headOf(frame, species).elements.map(compile), "head", frame, detail, built);
  heads.set(key, built);
  return built;
}

const joined = (a: readonly number[], b: readonly number[]): number[] => [...a, ...b];

// The whole mesh of a species at a detail (smaller is finer): the shared body and that species' head, joined.
export function baseFor(species: Species, detail: number): Base {
  const key = `${species}:${String(detail)}`;
  const kept = bases.get(key);
  if (kept !== undefined) return kept;
  const frame = wrestlerFrame();
  const { built: body, deltas } = bodyOf(detail);
  const head = headBuilt(species, detail);
  const offset = body.positions.length / 3;
  const geometry = new BufferGeometry();
  const positions = joined(body.positions, head.positions);
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(joined(body.normals, head.normals)), 3));
  geometry.setAttribute("skinIndex", new BufferAttribute(new Uint16Array(joined(body.skinIndex, head.skinIndex)), 4));
  geometry.setAttribute("skinWeight", new BufferAttribute(new Float32Array(joined(body.skinWeight, head.skinWeight)), 4));
  geometry.setAttribute("region", new BufferAttribute(new Uint8Array(joined(body.regions, head.regions)), 2));
  geometry.setAttribute("blend", new BufferAttribute(new Float32Array(joined(body.blend, head.blend)), 1));
  geometry.setAttribute("occlusion", new BufferAttribute(new Float32Array(joined(body.occlusion, head.occlusion)), 1));
  const triangles = joined(body.triangles, head.triangles.map((vertex) => vertex + offset));
  const count = positions.length / 3;
  geometry.setIndex(new BufferAttribute(count > 65_535 ? new Uint32Array(triangles) : new Uint16Array(triangles), 1));
  geometry.morphAttributes["position"] = deltas.map((delta) => {
    const full = new Float32Array(positions.length);
    full.set(delta);
    return new BufferAttribute(full, 3);
  });
  geometry.morphTargetsRelative = true;
  geometry.computeBoundingSphere();
  const made = { frame, geometry, plan: headOf(frame, species) };
  bases.set(key, made);
  return made;
}
