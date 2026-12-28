import { block, lots } from "./constants.ts";
import type { Point } from "./types.ts";
import { at } from "./world.ts";

// The pavement. A thing that stands on a street (a tap, a desk, a letter in a mailbox, a menu board) stands at its kerb, `kerbGap` out
// from the buildings' faces, not on the street's middle line where the traffic runs. A point on a street running one way is moved across
// to the nearer pavement; a point at a crossing, in a lot or off the streets stays where it is.
export const kerbGap = 300;
const [[, nearFace], [farFace, lastFace]] = lots;
const across = (value: number): number | null => {
  const local = ((value % block) + block) % block;
  const base = value - local;
  if (local > nearFace && local < farFace)
    return base + (local < block / 2 ? nearFace + kerbGap : farFace - kerbGap);
  if (local > lastFace) return base + lastFace + kerbGap;
  if (local < lots[0][0]) return base + lots[0][0] - kerbGap;
  return null;
};
export function kerbside(point: Point): Point {
  const x = across(point.x);
  const z = across(point.z);
  if (x !== null && z === null) return { x, z: point.z };
  if (z !== null && x === null) return { x: point.x, z };
  return point;
}
// The way a thing at the kerb faces, toward the street's middle, as one of sixteen headings (0 east, 4 south, 8 west, 12 north).
export function kerbFacing(point: Point): number {
  const local = (value: number): number => ((value % block) + block) % block;
  const lx = local(point.x);
  const lz = local(point.z);
  const street = (value: number): number =>
    value > nearFace && value < farFace
      ? block / 2
      : value > lastFace
        ? block
        : 0;
  const inStreet = (value: number): boolean =>
    (value > nearFace && value < farFace) ||
    value > lastFace ||
    value < lots[0][0];
  if (inStreet(lx) && !inStreet(lz)) return lx < street(lx) ? 0 : 8;
  if (inStreet(lz) && !inStreet(lx)) return lz < street(lz) ? 4 : 12;
  return 4;
}
// A borough's point, moved to its kerb.
export const kerbAt = (borough: number, dx: number, dz: number): Point =>
  kerbside(at(borough, dx, dz));
