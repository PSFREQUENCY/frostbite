import {
  hasSettlement,
  peakBase,
  terrainAt,
  type Terrain,
} from "../rules/chunks.ts";
import { hash } from "../rules/noise.ts";

// World space for the 3D view. A chunk of the rules is a square 96 metres on a side; x runs east and z south, as the rules' coordinates do,
// and y is up. The scene is rebased on the chunk the wanderer stands in (its centre is the origin), so numbers stay small however far the
// wanderer walks. Height is presentation: a smooth field built on the same lattice the rules sample, so the hills of a chunk are where the
// rules say hills are, and it is continuous across chunk edges. Nothing here feeds back into the rules.
export const chunkSize = 96;
export const half = chunkSize / 2;

// The same lattice hashes as the rules' value noise, blended smoothly between points, so it can be read anywhere, not only at chunk centres.
export function smoothNoise(
  seed: number,
  x: number,
  y: number,
  spacing: number,
  salt: number,
): number {
  const gx = Math.floor(x / spacing);
  const gy = Math.floor(y / spacing);
  const fx = x / spacing - gx;
  const fy = y / spacing - gy;
  const corner = (dx: number, dy: number): number =>
    (hash(seed, gx + dx, gy + dy, salt) & 1023) / 1023;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = corner(0, 0) + (corner(1, 0) - corner(0, 0)) * sx;
  const bottom = corner(0, 1) + (corner(1, 1) - corner(0, 1)) * sx;
  return top + (bottom - top) * sy;
}

// The rules' answers about a chunk, remembered by the view (they are pure, so remembering them changes nothing but the time they take).
const lands = new Map<number, Terrain>();
const towns = new Map<number, boolean>();
const keyOf = (x: number, y: number): number => x * 200_003 + y;
let rememberedSeed = -1;

// What was remembered belongs to one seed; a new chronicle forgets it.
function forSeed(seed: number): void {
  if (seed === rememberedSeed) return;
  rememberedSeed = seed;
  lands.clear();
  towns.clear();
}

export function landAt(seed: number, x: number, y: number): Terrain {
  forSeed(seed);
  const key = keyOf(x, y);
  const known = lands.get(key);
  if (known !== undefined) return known;
  if (lands.size > 8_192) lands.clear();
  const land = terrainAt(seed, x, y);
  lands.set(key, land);
  return land;
}

export function townAt(seed: number, x: number, y: number): boolean {
  forSeed(seed);
  const key = keyOf(x, y);
  const known = towns.get(key);
  if (known !== undefined) return known;
  if (towns.size > 8_192) towns.clear();
  const town = hasSettlement(seed, x, y);
  towns.set(key, town);
  return town;
}

// How rugged each kind of land is, in metres of small relief.
const roughness: Readonly<Record<Terrain, number>> = {
  crags: 9,
  forest: 2.5,
  hills: 6,
  marsh: 0.6,
  meadow: 1.1,
  steppe: 0.9,
};

// The relief's size at a point, blended between the four nearest chunk centres so no edge between two kinds of land is a step.
export function ruggedness(seed: number, fx: number, fy: number): number {
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  const at = (x: number, y: number): number => roughness[landAt(seed, x, y)];
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx;
  const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
  return top + (bottom - top) * ty;
}

export interface Place {
  readonly cx: number;
  readonly cy: number;
  readonly lx: number;
  readonly lz: number;
}

// Which chunk a point of the world falls in (in chunks from the scene's centre chunk) and where in it.
export function placeOf(x: number, z: number): Place {
  const cx = Math.floor((x + half) / chunkSize);
  const cy = Math.floor((z + half) / chunkSize);
  return { cx, cy, lx: x - cx * chunkSize, lz: z - cy * chunkSize };
}

// The ground's height in metres at a point given in metres east and south of the rules' origin.
export function groundAt(seed: number, wx: number, wz: number): number {
  const fx = wx / chunkSize;
  const fy = wz / chunkSize;
  const broad =
    (2 * smoothNoise(seed, fx, fy, 8, 1) + smoothNoise(seed, fx, fy, 3, 2)) / 3;
  const cx = Math.round(fx);
  const cy = Math.round(fy);
  // Two octaves of fine relief on axes turned against the lattice, so no grid shows in the hills.
  const ux = wx * 0.8 - wz * 0.6;
  const uz = wx * 0.6 + wz * 0.8;
  const fine =
    (smoothNoise(seed, ux / 9, uz / 9, 1, 5) - 0.5) * 0.22 +
    (smoothNoise(seed, uz / 29, -ux / 29, 1, 6) - 0.5) * 1.6;
  let height = broad * 46 - 12 + fine * ruggedness(seed, fx, fy);
  // A settlement levels the ground it stands on: a square of packed earth, blending into the land around it.
  if (townAt(seed, cx, cy)) {
    const reach = Math.hypot(wx - cx * chunkSize, wz - cy * chunkSize);
    const level = broad * 46 - 12;
    const blend = Math.min(1, Math.max(0, (reach - 30) / 16));
    height = level + (height - level) * blend;
  }
  return height;
}

// The centre of each Archon spire in metres: a chunk and a half beyond its base chunk, away from where the chronicle began, so the base
// chunk is the spire's foot.
export function spireCentre(
  seed: number,
  peak: number,
): { readonly x: number; readonly z: number } {
  const base = peakBase(seed, peak);
  const reach = Math.max(1, Math.hypot(base.x, base.y));
  return {
    x: base.x * chunkSize + (base.x / reach) * chunkSize * 1.5,
    z: base.y * chunkSize + (base.y / reach) * chunkSize * 1.5,
  };
}

export const spireHeight = 820;
export const spireRadius = 170;

// Where the works of a settlement stand, around its square, facing in: a ring 26 metres out, turned by the place's own hash.
export function workSpot(
  seed: number,
  cx: number,
  cy: number,
  work: number,
): { readonly angle: number; readonly x: number; readonly z: number } {
  const turn = (hash(seed, cx, cy, 51) % 360) * (Math.PI / 180);
  const angle = turn + (work * Math.PI) / 3;
  const ring = 26 + (hash(seed, cx * 7 + work, cy, 52) % 5);
  return { angle, x: Math.cos(angle) * ring, z: Math.sin(angle) * ring };
}

// A small presentation-only random stream (a scene's scatter of trees, a person's face): seeded, never part of the rules.
export function scatterOf(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
}
