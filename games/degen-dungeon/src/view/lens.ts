import type { Vec } from "./camera.ts";
import { hillAt } from "./hill.ts";

// The shot being taken, if any: from the camera to the face it is on. Nobody passing by walks through it: the city's extras, its traffic
// and its crowds leave out whoever would stand between the two, or right in front of the camera, for as long as the shot lasts.
export interface Shot {
  readonly face: Vec;
  readonly from: Vec;
}
export const lens: { shot: Shot | null } = { shot: null };

export function inShot(x: number, z: number, r = 0.5): boolean {
  if (lens.shot === null) return false;
  const { face, from } = lens.shot;
  const [dx, dz] = [face[0] - from[0], face[2] - from[2]];
  const far = Math.hypot(dx, dz);
  const part = Math.min(
    1,
    Math.max(
      0,
      ((x - from[0]) * dx + (z - from[2]) * dz) / Math.max(0.01, far * far),
    ),
  );
  const [px, pz] = [from[0] + dx * part, from[2] + dz * part];
  // Over their heads they are in nobody's way.
  const high = from[1] + (face[1] - from[1]) * part - hillAt(px, pz);
  if (high > 2.3) return false;
  const off = Math.hypot(x - px, z - pz);
  return off < r + 0.15 + part * 0.25 || (part === 0 && off < r + 0.9);
}
