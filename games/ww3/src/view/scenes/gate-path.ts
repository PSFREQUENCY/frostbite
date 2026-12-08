import { CatmullRomCurve3, Vector3 } from "three";

import { gateScale, tunnel } from "./gate-cave.ts";

// The magical spark's way to the Fate Gate, which the camera follows: in at the tunnel's far end, weaving from side to side and up and
// down between the crystals all the way along, out into the cave, round the huge gate (left, up across the face of its arch, and down
// the right), and in to settle over the spot before the doors where the hologram rises.

const door = -4 * gateScale;
// Where the figure stops before the doors, and the hologram over them.
export const stand = door + 10;
export const holoAt = [0, 7.6, stand] as const;

const path = new CatmullRomCurve3(
  [
    [0, 5, tunnel.far - 2],
    [3.4, 3, 160],
    [-3.4, 6.4, 136],
    [2.6, 3.4, 112],
    [-3, 6.6, 88],
    [2, 4, 62],
    [0, 5, tunnel.mouth + 8],
    [-14, 10, 18],
    [-25, 18, -4],
    [-12, 30, 6],
    [10, 31, 6],
    [24, 18, -4],
    [13, 9, 6],
    [...holoAt],
  ].map(([x = 0, y = 0, z = 0]) => new Vector3(x, y, z)),
  false,
  "centripetal",
);

// The spark's place and heading at `u` along its way (0 to 1, at an even speed).
export function sparkAt(u: number): {
  readonly at: Vector3;
  readonly ahead: Vector3;
} {
  const f = Math.max(0, Math.min(1, u));
  return { ahead: path.getTangentAt(f), at: path.getPointAt(f) };
}
