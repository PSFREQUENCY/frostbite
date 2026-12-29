import { block } from "../rules/constants.ts";
import { lofts, rooms } from "../rules/rooms.ts";
import { spots } from "../rules/places.ts";
import { venues } from "../rules/venues.ts";
import { kerbs, type Kerb } from "./kerbs.ts";
import { styles } from "./lots.ts";
import { stairs } from "./podium.ts";

// Who has which bit of pavement. A pavement is three metres wide: people walk along the half by the walls, and everything that stands
// there stands along the kerb, no two things in one place, none in a doorway, on the Global DEX's steps, before a story's person or in the
// way of a parked ride. Whatever does stand where people walk (someone waiting, a hero's patio) they go round, and so does the hero.
export type TreeKind = "palm" | "tree";
export interface Solid {
  readonly r: number;
  readonly x: number;
  readonly z: number;
}
// How far out from the walls things stand, and the two lines people walk along, one each way (metres).
export const kerbLine = 2.42;
export const lanes = [0.75, 1.45] as const;

const taken: Solid[] = [];
const clear = (x: number, z: number, r: number): boolean =>
  taken.every((one) => Math.hypot(one.x - x, one.z - z) > one.r + r);
const claim = <T extends { readonly x: number; readonly z: number }>(
  list: readonly T[],
  r: number,
  keep: (one: T, index: number) => boolean = () => true,
): readonly T[] =>
  list.filter((one, index) => {
    if (!keep(one, index) || !clear(one.x, one.z, r)) return false;
    taken.push({ r, x: one.x, z: one.z });
    return true;
  });
const hold = (r: number, x: number, z: number): void =>
  void taken.push({ r, x, z });

// What is already there: the places of the story and of the rides, the doorways, the forecourts, the steps.
for (const { door } of rooms)
  hold(2.6, (door.x0 + door.x1) / 200, (door.z0 + door.z1) / 200);
for (const { kind, north, room } of rooms)
  if (kind === "gas")
    for (const u of [1.5, 4.5, 7.5, 10.5])
      hold(3, room.x0 / 100 + u, north ? room.z0 / 100 - 3 : room.z1 / 100 + 3);
for (const { north, room } of lofts)
  for (const u of [2, 5, 9])
    hold(2.4, room.x0 / 100 + u, north ? room.z0 / 100 - 3 : room.z1 / 100 + 3);
for (let x = stairs.x0; x <= stairs.x1; x += 2) hold(2, x, stairs.z0 + 1);
for (const { middle, out } of venues)
  hold(4, middle.x / 100, middle.z / 100 + out * 22);
for (const spot of spots)
  if ((spot.floor ?? 0) === 0)
    hold(spot.kind === "parked" ? 1.3 : 1.1, spot.x / 100, spot.z / 100);

const boroughs = Array.from({ length: 9 }, (_, borough) => ({
  left: (block * (borough % 3)) / 100,
  top: (block * Math.floor(borough / 3)) / 100,
}));
const crossing = [
  [-1, -1],
  [1, -1],
  [-1, 1],
  [1, 1],
] as const;
export interface Corner extends Kerb {
  // Which pair of lights it is with: they go green by turns.
  readonly pair: number;
}
// Traffic lights on the four corners of every borough's crossroads, by the kerb.
export const signals: readonly Corner[] = boroughs.flatMap(({ left, top }) =>
  crossing.map(([dx, dz], index) => ({
    pair: index % 2,
    turn: index % 2 === 0 ? 0 : Math.PI,
    x: left + 60 + dx * 7.7,
    z: top + 60 + dz * 7.7,
  })),
);
claim(signals, 0.7, () => true);
// The trees of the boroughs that have them, in gratings along the kerb.
export const streetTrees: readonly (Kerb & { readonly kind: TreeKind })[] =
  boroughs.flatMap(({ left, top }, borough) => {
    const kind = styles[borough]?.trees ?? null;
    if (kind === null) return [];
    return claim(
      Array.from({ length: 28 }, (_, k) => {
        const along = (k % 7) * 16 + 8;
        const side = k % 4 < 2 ? 50 + kerbLine - 0.3 : 70 - kerbLine + 0.3;
        return k % 2 === 0
          ? { along, kind, turn: 0, x: left + along, z: top + side }
          : { along, kind, turn: 0, x: left + side, z: top + along };
      }),
      0.9,
      ({ along }) => along < 46 || along > 74,
    );
  });
// The screens on poles by each crossroads, one each way, as near to it as there is room for.
export const screens: readonly Kerb[] = boroughs.flatMap(({ left, top }) =>
  [
    (out: number) => ({ turn: Math.PI / 2, x: left + 52.4, z: top + 60 - out }),
    (out: number) => ({ turn: 0, x: left + 60 + out, z: top + 67.6 }),
  ].flatMap((at) => claim([13, 14, 20, 22, 25].map(at), 1).slice(0, 1)),
);
export const lamps = claim(kerbs(17, kerbLine, 1), 0.7);
export const benches = claim(
  kerbs(19, kerbLine - 0.15, 3),
  1.15,
  (_, index) => index % 2 === 0,
);
// A bin at the end of each bench, where there is room.
export const bins = claim(
  benches.map(({ turn, x, z }) => ({
    turn,
    x: x + Math.cos(turn) * 1.65,
    z: z - Math.sin(turn) * 1.65,
  })),
  0.35,
);
export const hydrants = claim(kerbs(29, kerbLine + 0.1, 2), 0.4);
export const planters = claim(
  kerbs(23, kerbLine - 0.1, 6),
  1.1,
  (_, index) => index % 2 === 1,
);
export const newsboxes = claim(kerbs(31, kerbLine - 0.05, 4), 0.5);
export const mailboxes = claim(
  kerbs(37, kerbLine - 0.05, 8),
  0.5,
  (_, index) => index % 3 === 0,
);
export const meters = claim(kerbs(9, kerbLine + 0.25, 9), 0.3);
export const bollards = claim(
  boroughs.flatMap(({ left, top }) =>
    crossing.flatMap(([dx, dz]) =>
      [9.4, 10.9].flatMap((out) => [
        { turn: 0, x: left + 60 + dx * out, z: top + 60 + dz * 7.35 },
        { turn: 0, x: left + 60 + dx * 7.35, z: top + 60 + dz * out },
      ]),
    ),
  ),
  0.25,
);

// Everything a body bumps into along the pavements.
export const solids: readonly Solid[] = [
  ...(
    [
      [signals, 0.28],
      [streetTrees, 0.35],
      [screens, 0.35],
      [lamps, 0.25],
      [benches, 0.75],
      [bins, 0.36],
      [hydrants, 0.24],
      [planters, 0.75],
      [newsboxes, 0.4],
      [mailboxes, 0.42],
      [meters, 0.14],
      [bollards, 0.14],
    ] as const
  ).flatMap(([list, r]) => list.map(({ x, z }) => ({ r, x, z }))),
];
// Who stands waiting on a pavement: walkers go round them.
const waiting: readonly Solid[] = spots.flatMap(({ floor = 0, kind, x, z }) =>
  floor === 0 && (kind === "talk" || kind === "offer" || kind === "gig")
    ? [{ r: 0.45, x: x / 100, z: z / 100 }]
    : [],
);

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
// How far to the side somebody walking a line at (x, z) along (dx, dz) steps to pass what stands on it: toward the walls or the road,
// whichever is less, starting two metres before and done two metres after.
export function stepRound(
  x: number,
  z: number,
  dx: number,
  dz: number,
  more: readonly Solid[] = [],
): readonly [number, number] {
  let side = 0;
  for (const one of [...waiting, ...more]) {
    const [ox, oz] = [one.x - x, one.z - z];
    const along = ox * dx + oz * dz;
    if (Math.abs(along) > one.r + 2.2) continue;
    const across = ox * -dz + oz * dx;
    const room = one.r + 0.42;
    if (Math.abs(across) >= room) continue;
    const shift = across >= 0 ? across - room : across + room;
    const push = shift * smooth(1 - (Math.abs(along) - one.r) / 2.2);
    if (Math.abs(push) > Math.abs(side)) side = push;
  }
  return [-dz * side, dx * side];
}

// The hero shown going round what stands in the street, though the rules let them through it: pushed clear of each solid thing, the push
// eased so nobody jumps.
export interface Around {
  at(x: number, z: number, wide: number, dt: number): readonly [number, number];
}
const cell = 6;
const keyOf = (x: number, z: number): string =>
  `${String(Math.floor(x / cell))},${String(Math.floor(z / cell))}`;
export function createAround(list: readonly Solid[] = solids): Around {
  const cells = new Map<string, Solid[]>();
  for (const one of list) {
    const key = keyOf(one.x, one.z);
    cells.set(key, [...(cells.get(key) ?? []), one]);
  }
  const push = { x: 0, z: 0 };
  const last = { x: 0, z: 0 };
  return {
    at(x, z, wide, dt) {
      // Put somewhere else at once, there is nothing to ease from.
      if (Math.hypot(x - last.x, z - last.z) > 4) push.x = push.z = 0;
      const [wayX, wayZ] = [x - last.x, z - last.z];
      Object.assign(last, { x, z });
      const want = { x: 0, z: 0 };
      for (const i of [-1, 0, 1])
        for (const j of [-1, 0, 1])
          for (const one of cells.get(keyOf(x + i * cell, z + j * cell)) ??
            []) {
            const room = one.r + wide;
            const [ox, oz] = [x - one.x, z - one.z];
            const gap = Math.hypot(ox, oz);
            if (gap >= room) continue;
            // Straight at it, one side has to be chosen: always the same one.
            const flat = gap < 0.05 ? [-wayZ || 1, wayX] : [ox, oz];
            const long = Math.hypot(flat[0] ?? 1, flat[1] ?? 0) || 1;
            want.x += ((flat[0] ?? 1) / long) * (room - gap);
            want.z += ((flat[1] ?? 0) / long) * (room - gap);
          }
      const ease = Math.min(1, dt * 14);
      push.x += (want.x - push.x) * ease;
      push.z += (want.z - push.z) * ease;
      return [x + push.x, z + push.z];
    },
  };
}
