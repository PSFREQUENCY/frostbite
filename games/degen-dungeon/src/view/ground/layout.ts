import { block, island, lots } from "../../rules/constants.ts";

// How the ground lies (metres): every lot stands in a pavement three metres wide with a granite kerb, and the roads between are a step
// lower. A step up or down is taken over a foot's length, so nobody is seen to jump.
export const pavement = 3;
export const kerbDrop = 0.13;
const size = island / 100;
const bands = lots.map(
  ([near, far]) => [near / 100 - pavement, far / 100 + pavement] as const,
);
// How far inside a pavement's edge a line is (metres; less than nothing on the road).
const inside = (at: number): number => {
  const local = ((at % (block / 100)) + block / 100) % (block / 100);
  return Math.max(
    ...bands.map(([from, to]) => Math.min(local - from, to - local)),
  );
};
export function streetLevel(x: number, z: number): number {
  if (x < 0 || z < 0 || x > size || z > size) return 0;
  const edge = Math.min(inside(x), inside(z));
  return 0 - kerbDrop * Math.min(1, Math.max(0, 0.5 - edge / 0.3));
}
// The pavements: one slab round each lot, by its middle.
export const slabs: readonly (readonly [number, number, number])[] = Array.from(
  { length: 9 },
  (_, borough) => borough,
).flatMap((borough) =>
  bands.flatMap(([north, south]) =>
    bands.map(([west, east]) => {
      const left = (block / 100) * (borough % 3);
      const top = (block / 100) * Math.floor(borough / 3);
      return [
        left + (west + east) / 2,
        top + (north + south) / 2,
        east - west,
      ] as const;
    }),
  ),
);
