import type { Point } from "./types.ts";

// Meme Market Skate Park's lie, in centimetres from the middle of its lot (`venues.ts`): a bowl you ride up into and drop, three half
// pipes (a mini, a half pipe and a vert), three kinds of hill (a row of rollers, a table top and the big one), and two rails to grind.
// How high the ground is at a point is looked up in tables of whole numbers, so skating it replays exactly; the view draws the same
// shapes (`art/kit/skate.py`) and stands everyone on them. The numbers are a draft for the owner.
const middle: Point = { x: 26_900, z: 21_100 };
const reach = 2_100;
export const parkMiddle = middle;

// A curve of concrete from flat to nearly upright, `wide` along the ground and `tall`: part of a circle, its height at every centimetre.
export interface Curve {
  readonly at: readonly number[];
  readonly tall: number;
  readonly wide: number;
}
const curve = (wide: number, tall: number): Curve => {
  const round = (wide * wide + tall * tall) / (2 * tall);
  return {
    at: Array.from({ length: wide + 1 }, (_, d) =>
      Math.round(round - Math.sqrt(round * round - d * d)),
    ),
    tall,
    wide,
  };
};
const along = ({ at, tall, wide }: Curve, d: number): number =>
  d <= 0 ? 0 : d >= wide ? tall : (at[d] ?? tall);

// The bowl: flat at the bottom, up its curve to the lip, a deck round it, and a bank down to the ground outside.
export const bowl = {
  bank: 1_080,
  curve: curve(300, 170),
  deck: 840,
  flat: 420,
  lip: 720,
  x: -1_010,
  z: 1_010,
} as const;
// The half pipes, open at both ends, each lying north to south: `half` its length each way, `flat` its bottom and `deck` where its deck ends.
export interface Pipe extends Point {
  readonly curve: Curve;
  readonly deck: number;
  readonly flat: number;
  readonly half: number;
  readonly lip: number;
  readonly name: string;
}
const pipe = (
  name: string,
  x: number,
  z: number,
  half: number,
  flat: number,
  deck: number,
  made: Curve,
): Pipe => ({
  curve: made,
  deck: flat + made.wide + deck,
  flat,
  half,
  lip: flat + made.wide,
  name,
  x,
  z,
});
export const pipes: readonly Pipe[] = [
  pipe("mini", 1_270, 330, 330, 130, 90, curve(170, 110)),
  pipe("half pipe", 1_270, 1_480, 480, 170, 110, curve(250, 210)),
  pipe("vert", 1_350, -1_180, 420, 170, 120, curve(290, 300)),
];
// The hills: the big one is round; the table top has a ramp up each side; the rollers are three in a row, east to west.
export const bigHill = { r: 600, tall: 260, x: -1_480, z: -1_480 } as const;
export const table = {
  ramp: [200, 140],
  tall: 80,
  top: [120, 120],
  x: -260,
  z: -1_500,
} as const;
export const rollers = {
  count: 3,
  edge: 80,
  half: 200,
  long: 500,
  tall: 55,
  x: -1_250,
  z: -480,
} as const;
// The rails, five metres each way, south to north, half a metre up.
export const rails: readonly Point[] = [
  { x: 420, z: 900 },
  { x: 420, z: -500 },
];
export const railHalf = 500;
export const railTall = 47;

// (1 - u²)², in thousandths, for u in thousandths: a bump that is flat at its top and at its foot.
const bump = (u: number): number => {
  const v = 1_000 - Math.trunc((u * u) / 1_000);
  return v <= 0 ? 0 : Math.trunc((v * v) / 1_000);
};
const away = (x: number, z: number): number =>
  Math.floor(Math.sqrt(x * x + z * z));

function heightIn(x: number, z: number): number {
  const out = away(x - bowl.x, z - bowl.z);
  if (out < bowl.bank)
    return out <= bowl.deck
      ? along(bowl.curve, out - bowl.flat)
      : Math.trunc(
          (bowl.curve.tall *
            (1_000 -
              Math.trunc(
                ((out - bowl.deck) * 1_000) / (bowl.bank - bowl.deck),
              ))) /
            1_000,
        );
  for (const one of pipes) {
    const across = Math.abs(x - one.x);
    if (across <= one.deck && Math.abs(z - one.z) <= one.half)
      return along(one.curve, across - one.flat);
  }
  const up = away(x - bigHill.x, z - bigHill.z);
  if (up < bigHill.r)
    return Math.trunc(
      (bigHill.tall * bump(Math.trunc((up * 1_000) / bigHill.r))) / 1_000,
    );
  const [a, b] = [Math.abs(x - table.x), Math.abs(z - table.z)];
  const slope = Math.min(
    table.tall,
    Math.trunc(
      ((table.top[0] + table.ramp[0] - a) * table.tall) / table.ramp[0],
    ),
    Math.trunc(
      ((table.top[1] + table.ramp[1] - b) * table.tall) / table.ramp[1],
    ),
  );
  if (slope > 0) return slope;
  const [c, d] = [x - rollers.x, Math.abs(z - rollers.z)];
  const wide = (rollers.count * rollers.long) / 2;
  if (Math.abs(c) < wide && d < rollers.half + rollers.edge) {
    const u = ((c + wide) % rollers.long) - rollers.long / 2;
    const side = Math.min(
      1_000,
      ((rollers.half + rollers.edge - d) * 1_000) / rollers.edge,
    );
    return Math.trunc(
      (rollers.tall *
        Math.trunc(
          (bump(Math.trunc((u * 2_000) / rollers.long)) * Math.trunc(side)) /
            1_000,
        )) /
        1_000,
    );
  }
  return 0;
}
// How high the park's ground is at a point of the island (centimetres), nothing outside it.
export function parkHeight(x: number, z: number): number {
  const [dx, dz] = [x - middle.x, z - middle.z];
  return Math.abs(dx) > reach || Math.abs(dz) > reach
    ? 0
    : heightIn(Math.round(dx), Math.round(dz));
}
// Whether a point is in the park at all.
export const inSkatePark = (x: number, z: number): boolean =>
  Math.abs(x - middle.x) <= reach && Math.abs(z - middle.z) <= reach;

// What stops a board: the backs of the pipes' decks, and their ends where the curve is over a step high.
const step = 25;
const thick = 12;
export function parkWall(x: number, z: number): boolean {
  const [dx, dz] = [x - middle.x, z - middle.z];
  return pipes.some((one) => {
    const across = Math.abs(dx - one.x);
    const end = Math.abs(dz - one.z);
    if (across > one.deck + thick || end > one.half + thick) return false;
    return (
      across >= one.deck - thick ||
      (end >= one.half - thick && along(one.curve, across - one.flat) > step)
    );
  });
}
// The same for feet, which cannot walk up what is too steep to stand on either: a list of boxes, in the hall's own frame, for `furniture.ts`.
export const steeps: readonly (readonly [
  number,
  number,
  number,
  number,
  number,
  number,
])[] = pipes.flatMap((one) => {
  const steep = one.flat + Math.trunc((one.curve.wide * 6) / 10);
  const [mid, wide] = [(steep + one.deck) / 2, (one.deck - steep) / 2];
  return [1, -1].map(
    (side) =>
      [-(one.x + side * mid), -one.z, wide, one.half, 1_024, 0] as const,
  );
});

// The lip a board is at, going out over it: which way is out (a step on the ground, in units of 1,024), and how high the lip is.
export interface Lip {
  readonly out: readonly [number, number];
  readonly tall: number;
}
export function lipBetween(from: Point, to: Point): Lip | null {
  const [ax, az] = [from.x - middle.x, from.z - middle.z];
  const [bx, bz] = [to.x - middle.x, to.z - middle.z];
  const [was, now] = [
    away(ax - bowl.x, az - bowl.z),
    away(bx - bowl.x, bz - bowl.z),
  ];
  if (was < bowl.lip && now >= bowl.lip)
    return {
      out: [
        Math.trunc(((bx - bowl.x) * 1_024) / now),
        Math.trunc(((bz - bowl.z) * 1_024) / now),
      ],
      tall: bowl.curve.tall,
    };
  for (const one of pipes) {
    if (Math.abs(bz - one.z) > one.half) continue;
    if (Math.abs(ax - one.x) < one.lip && Math.abs(bx - one.x) >= one.lip)
      return { out: [bx > one.x ? 1_024 : -1_024, 0], tall: one.curve.tall };
  }
  return null;
}
// Whether a point is between a pipe's lips, or inside the bowl: where a board rolls from side to side by itself.
export function between(x: number, z: number): boolean {
  const [dx, dz] = [x - middle.x, z - middle.z];
  return (
    away(dx - bowl.x, dz - bowl.z) < bowl.lip ||
    pipes.some(
      (one) =>
        Math.abs(dx - one.x) < one.lip && Math.abs(dz - one.z) <= one.half,
    )
  );
}
