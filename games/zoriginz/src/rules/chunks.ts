import { peakNames } from "./constants.ts";
import { hash, pick, valueNoise } from "./noise.ts";

// The endless world, a chunk at a time: what the land is, whether people live there, and where the three Archon Peaks stand. All of it
// follows from the seed and the chunk's coordinates, so a chunk is made when it is first needed and nothing about it is stored until
// someone changes it (the settlements the wanderer has known are kept by the rules; everything else is this function).
export const terrains = [
  "meadow",
  "steppe",
  "forest",
  "marsh",
  "hills",
  "crags",
] as const;
export type Terrain = (typeof terrains)[number];

// Weeks to cross a chunk of each kind of land, and the extra provisions it costs.
export const crossing: Readonly<
  Record<Terrain, { readonly weeks: number; readonly extra: number }>
> = {
  crags: { extra: 1, weeks: 3 },
  forest: { extra: 0, weeks: 2 },
  hills: { extra: 0, weeks: 2 },
  marsh: { extra: 1, weeks: 2 },
  meadow: { extra: 0, weeks: 1 },
  steppe: { extra: 0, weeks: 1 },
};

// Twelve bearings, a twelfth of a turn apart, as whole thousandths (east, then clockwise; y grows to the south).
const bearings: readonly (readonly [number, number])[] = [
  [1000, 0],
  [866, 500],
  [500, 866],
  [0, 1000],
  [-500, 866],
  [-866, 500],
  [-1000, 0],
  [-866, -500],
  [-500, -866],
  [0, -1000],
  [500, -866],
  [866, -500],
];

export interface Point {
  readonly x: number;
  readonly y: number;
}

// The base of each Archon Peak: three bearings a third of a turn apart, turned by the seed, sixteen to twenty-two chunks out.
export function peakBase(seed: number, peak: number): Point {
  const turn = ((seed >>> 0) % 12) + 4 * peak;
  const [bx, by] = bearings[turn % 12] ?? [1000, 0];
  const reach = 16 + (hash(seed, peak, 0, 11) % 7);
  return {
    x: Math.round((bx * reach) / 1000),
    y: Math.round((by * reach) / 1000),
  };
}

export const peaks = (seed: number): readonly Point[] =>
  peakNames.map((_, peak) => peakBase(seed, peak));

export const reach = (a: Point, b: Point): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// The peak whose base is this chunk, or -1.
export function peakAt(seed: number, x: number, y: number): number {
  return peaks(seed).findIndex((base) => base.x === x && base.y === y);
}

function nearestPeak(seed: number, x: number, y: number): number {
  return Math.min(...peaks(seed).map((base) => reach(base, { x, y })));
}

export function terrainAt(seed: number, x: number, y: number): Terrain {
  if (nearestPeak(seed, x, y) <= 1) return "crags";
  const height = Math.trunc(
    (2 * valueNoise(seed, x, y, 8, 1) + valueNoise(seed, x, y, 3, 2)) / 3,
  );
  const wet = valueNoise(seed, x, y, 6, 3);
  if (height >= 760) return "crags";
  if (height >= 600) return "hills";
  if (wet >= 700 && height < 380) return "marsh";
  if (wet >= 520) return "forest";
  return wet < 280 ? "steppe" : "meadow";
}

// Whether people live in this chunk: always where the chronicle begins, and about one chunk in six elsewhere, never on crags or marsh
// or within two chunks of a peak.
export function hasSettlement(seed: number, x: number, y: number): boolean {
  if (x === 0 && y === 0) return true;
  const land = terrainAt(seed, x, y);
  if (land === "crags" || land === "marsh") return false;
  if (nearestPeak(seed, x, y) < 3) return false;
  return pick(seed, x, y, 7, 100) < 16;
}

// 0 a hamlet, 1 a village, 2 a town.
export function settlementSize(seed: number, x: number, y: number): number {
  if (x === 0 && y === 0) return 1;
  const roll = pick(seed, x, y, 8, 10);
  return roll < 5 ? 0 : roll < 9 ? 1 : 2;
}

// A whole-number key for a chunk, for the list of chunks walked.
export const chunkKey = (x: number, y: number): number => x * 200_003 + y;
