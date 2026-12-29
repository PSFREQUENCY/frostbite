import { Color } from "three";

import { depth, front } from "./shop-frame.ts";

// The two floors of flats over a shop, in the shop's own frame (`u` across, `w` out from its back wall): painted brick in a quieter shade
// of the shop's colour, windows on the street, the yard and both sides, and a parapet round the roof (`roofscape.ts` lays that).
type Six = readonly [
  u: number,
  w: number,
  y: number,
  width: number,
  height: number,
  deep: number,
];
const dye = new Color();
const brick = new Color("#8d7d72");
const middle = 5.6;
const long = depth + 0.6;

export function flatsOver(
  face: string,
  put: (part: "trim" | "wall", ...box: [...Six, string]) => void,
  pane: (...box: Six) => void,
): void {
  const quiet = `#${dye.set(face).lerp(brick, 0.38).getHexString()}`;
  put("wall", middle, front / 2, 7.1, long, 6.8, front, quiet);
  for (const y of [6.4, 9]) {
    for (const [w, way] of [
      [front, 1],
      [0, -1],
    ] as const)
      for (const u of [1.8, 5.6, 9.4]) {
        put("trim", u, w + way * 0.02, y, 1.5, 1.7, 0.08, "#2a2e36");
        put("trim", u, w + way * 0.1, y - 0.92, 1.8, 0.1, 0.24, "#ddd8cc");
        put("trim", u, w + way * 0.05, y + 0.94, 1.7, 0.2, 0.12, "#c9c4b8");
        put("trim", u, w + way * 0.075, y, 0.06, 1.5, 0.04, "#e6e2d8");
        put("trim", u, w + way * 0.075, y + 0.12, 1.36, 0.05, 0.04, "#e6e2d8");
        pane(u, w + way * 0.07, y, 1.3, 1.5, 0.02);
      }
    for (const [u, way] of [
      [-0.3, -1],
      [depth + 0.3, 1],
    ] as const)
      for (const w of [2.6, 7.4]) {
        put("trim", u + way * 0.02, w, y, 0.08, 1.7, 1.3, "#2a2e36");
        put("trim", u + way * 0.1, w, y - 0.92, 0.24, 0.1, 1.6, "#ddd8cc");
        pane(u + way * 0.07, w, y, 0.02, 1.5, 1.1);
      }
  }
  put("trim", middle, front + 0.1, 10.1, long + 0.1, 0.16, 0.3, "#c9c4b8");
  put("trim", middle, front / 2, 10.56, long + 0.1, 0.2, front + 0.1, quiet);
  for (const [u, w, wide, deep] of [
    [middle, 0.1, long + 0.2, 0.3],
    [middle, front - 0.1, long + 0.2, 0.3],
    [-0.15, front / 2, 0.3, front],
    [depth + 0.15, front / 2, 0.3, front],
  ] as const) {
    put("trim", u, w, 10.86, wide, 0.6, deep, quiet);
    put("trim", u, w, 11.18, wide + 0.08, 0.08, deep + 0.1, "#d5d0c4");
  }
}
