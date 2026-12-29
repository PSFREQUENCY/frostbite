import type { DayState, Draft, Point } from "./types.ts";
import { onRoof, wallBeside } from "./world.ts";

// The flat behind a window up a wall. Climbing in, the hero stands in a real room with walls, furniture they cannot walk through and
// maybe somebody at home; they walk about, talk to whoever is in, turn up what was left behind, look out over the town, and leave by the
// window they came in at or by the stairs. A flat lies straight behind its wall, inside the building, and everything in it is given in
// the flat's own frame, in cm: `u` along the wall from the middle of the window (to the left of someone looking out), `w` in from the
// wall.
export type Home = "empty" | "loft" | "snack";
export interface Flat {
  // Which way into the building, a unit on the ground.
  readonly east: number;
  readonly south: number;
  readonly home: Home;
  // The window's name today (`windows.ts`), and the storey it is on.
  readonly id: string;
  readonly level: number;
  // The middle of the window at the wall's inner face, and where the climber clung outside it.
  readonly out: Point;
  readonly x: number;
  readonly z: number;
}
// The floor a flat counts as, half its width, how deep it is, and how close a body comes to its walls.
export const flatFloor = 31;
export const flatHalf = 290;
export const flatDeep = 500;
const body = 35;
const wallThick = 20;

// What stands in each kind of flat, that nobody walks through: from and to along the wall, and from and to in from it.
type Block = readonly [u0: number, u1: number, w0: number, w1: number];
export const flatBlocks: Readonly<Record<Home, readonly Block[]>> = {
  empty: [[-290, -195, 370, 500]],
  loft: [
    [225, 290, 180, 400],
    [-220, -140, 215, 305],
    [-290, -220, 335, 455],
  ],
  snack: [
    [-290, -180, 150, 410],
    [20, 290, 425, 500],
    [145, 265, 150, 220],
    [205, 290, 0, 100],
  ],
};
// Where things are done in a flat: the window, the stairs' door at the back, whoever is in, and what an empty flat still hides.
export const flatPlaces = {
  find: [160, 330],
  host: { loft: [-70, 300], snack: [70, 340] },
  stairs: [-110, 465],
  window: [0, 45],
} as const;
const reach = 130;

export const inFlat = (
  flat: Pick<Flat, "east" | "south" | "x" | "z">,
  u: number,
  w: number,
): Point => ({
  x: flat.x - flat.south * u + flat.east * w,
  z: flat.z + flat.east * u + flat.south * w,
});
export const flatFrame = (
  flat: Pick<Flat, "east" | "south" | "x" | "z">,
  { x, z }: Point,
): readonly [u: number, w: number] => [
  flat.east * (z - flat.z) - flat.south * (x - flat.x),
  flat.east * (x - flat.x) + flat.south * (z - flat.z),
];

// Whether a point is on a flat's floor, clear of its walls and what stands in it.
export const onFlat =
  (flat: Flat) =>
  (x: number, z: number): boolean => {
    const [u, w] = flatFrame(flat, { x, z });
    return (
      Math.abs(u) <= flatHalf - body &&
      w >= body &&
      w <= flatDeep - body &&
      !flatBlocks[flat.home].some(
        ([u0, u1, w0, w1]) =>
          u > u0 - body && u < u1 + body && w > w0 - body && w < w1 + body,
      )
    );
  };

// The flat behind the wall a climber clings to, or null where there is no room for one (a corner, a landmark, a hollow lot).
export function flatBehind(
  day: Pick<DayState, "level" | "x" | "z">,
  home: Home,
  id: string,
): Flat | null {
  const wall = wallBeside(day.x, day.z);
  if (wall === null) return null;
  const { east, south } = wall;
  const wide = {
    east,
    south,
    x: day.x + east * (wall.gap + wallThick),
    z: day.z + south * (wall.gap + wallThick),
  };
  // Near the end of a building the flat's window is a little way along the wall.
  for (const along of [0, 100, -100, 200, -200, 300, -300]) {
    const at = { ...wide, ...inFlat(wide, along, 0) };
    const fits = [-flatHalf, flatHalf].every((u) =>
      [20, flatDeep].every((w) => {
        const corner = inFlat(at, u, w);
        return onRoof(corner.x, corner.z);
      }),
    );
    if (fits)
      return { ...at, home, id, level: day.level, out: { x: day.x, z: day.z } };
  }
  return null;
}

export function enterFlat(day: Draft, flat: Flat): void {
  const { x, z } = inFlat(flat, 0, 190);
  Object.assign(day, { dir: -1, flat, floor: flatFloor, level: 0, x, z });
}
// Out of the window onto the wall again, or down the stairs to the pavement under it.
export function leaveFlat(day: Draft, stairs = false): string | null {
  const { flat } = day;
  if (flat === null) return "you are not in a flat";
  const level = stairs ? 0 : flat.level;
  Object.assign(day, { dir: -1, flat: null, floor: 0, level, ...flat.out });
  return null;
}

// What is in reach in the flat: the nearest of its places, or null. What an empty flat hides is found once.
export type FlatPlace = "find" | "host" | "stairs" | "window";
export function flatPlaceAt(
  day: Pick<DayState, "done" | "flat" | "x" | "z">,
): FlatPlace | null {
  const { flat } = day;
  if (flat === null) return null;
  const { home, id } = flat;
  const [u, w] = flatFrame(flat, day);
  const places: readonly (readonly [FlatPlace, readonly [number, number]])[] = [
    ["window", flatPlaces.window],
    ["stairs", flatPlaces.stairs],
    ...(home === "empty"
      ? day.done.includes(`${id}-met`)
        ? []
        : [["find", flatPlaces.find] as const]
      : [["host", flatPlaces.host[home]] as const]),
  ];
  const near = places
    .map(([name, [pu, pw]]) => [name, (pu - u) ** 2 + (pw - w) ** 2] as const)
    .filter(([, gap]) => gap <= reach ** 2)
    .sort((a, b) => a[1] - b[1])[0];
  return near === undefined ? null : near[0];
}
