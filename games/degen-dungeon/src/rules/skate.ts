import { units } from "./headings.ts";
import { between, lipBetween, parkHeight } from "./skate-park.ts";
import type { Draft } from "./types.ts";

// How a board rolls. A foot pushes it along while a way is held (harder at a run), it carves round to that way rather than turning on the
// spot, a way held against it drags a foot to stop it, and let go it rolls on till it runs down. Uphill it slows and downhill it gathers
// speed, as anything does; too slow for a wall, it rolls back down it. Fast enough over the lip of a half pipe or the bowl it goes up into
// the air, turns, and comes down the way it came, so whoever keeps a way held goes from wall to wall, higher each time. Crouched, a board
// goes over the lip and out on to the deck instead. All whole numbers: speeds are tenths of a centimetre a tick.
export const cruise = 190;
export const sprint = 300;
const tuck = 110;
const [push, shove] = [5, 8];
const drag = 12;
const friction = 2;
// Twice what falling adds, for speeds in tenths and heights in centimetres.
const fall = 218;
const slowest = 20;
// How high over a lip anybody goes, as a speed.
const highest = 218;
// Under this, a board at the lip turns there without leaving it.
const airborne = 60;

// A board in the air off a lip: since when, for how long (ticks), how high over the lip (centimetres), the way out over it, and how it
// goes on when it lands.
export interface Air {
  // How fast they drift along the lip meanwhile (tenths a tick), and which way that is.
  readonly along: number;
  readonly at: number;
  readonly high: number;
  readonly long: number;
  readonly out: readonly [number, number];
  readonly speed: number;
}
export const still = { air: null, roll: 0, rollDir: 0 } as const;

const apart = (from: number, to: number): number =>
  ((((to - from) % 16) + 24) % 16) - 8;
const root = (value: number): number => Math.floor(Math.sqrt(value));
// The heading (of the sixteen) nearest to a step on the ground.
const nearest = (x: number, z: number): number =>
  units.reduce(
    (best, [ux, uz], heading) =>
      ux * x + uz * z >
      (units[best]?.[0] ?? 0) * x + (units[best]?.[1] ?? 0) * z
        ? heading
        : best,
    0,
  );

// Across a slope a board slips down it: how far a tick (centimetres), east and south.
const slip = (rise: number): number =>
  Math.max(-9, Math.min(9, -Math.trunc(rise / 2)));
const slide = (x: number, z: number): readonly [number, number] => [
  slip(parkHeight(x + 10, z) - parkHeight(x - 10, z)),
  slip(parkHeight(x, z + 10) - parkHeight(x, z - 10)),
];

// The rider's part: a push, a carve or a dragged foot.
function ridden(day: Draft, walled: boolean): void {
  const { dir, gait } = day;
  if (dir < 0 || day.talk !== null) {
    if (!walled) day.roll = Math.max(0, day.roll - friction);
    return;
  }
  const turn = apart(day.rollDir, dir);
  if (day.roll < slowest && !walled) day.rollDir = dir;
  else if (Math.abs(turn) > 5) {
    // Between walls a board comes round by itself; anywhere else this is a foot down to stop.
    if (!walled) day.roll = Math.max(0, day.roll - drag);
    return;
  } else if (turn !== 0 && day.tick % 2 === 0) {
    day.rollDir = (day.rollDir + Math.sign(turn) + 16) % 16;
  }
  const most = gait === 1 ? sprint : gait === 2 ? tuck : cruise;
  if (day.roll < most)
    day.roll = Math.min(most, day.roll + (gait === 1 ? shove : push));
  else if (!walled) day.roll -= friction;
}

// One tick on a board. `open` says where wheels can go.
export function rolled(
  day: Draft,
  open: (x: number, z: number) => boolean,
): void {
  const { air } = day;
  if (air !== null) {
    if (day.tick < air.at + air.long) {
      // Up there they drift on along the lip.
      const z = day.z + Math.trunc((Math.abs(air.out[0]) * air.along) / 10_240);
      if (air.out[1] === 0 && between(day.x, z)) day.z = z;
      return;
    }
    day.air = null;
    day.roll = air.speed;
  }
  const walled = between(day.x, day.z);
  ridden(day, walled);
  const [ux, uz] = units[day.rollDir] ?? units[0];
  if (day.roll <= 0) return;
  const from = { x: day.x, z: day.z };
  const [sx, sz] = slide(day.x, day.z);
  const x =
    day.x +
    Math.trunc((ux * day.roll) / 10_240) +
    Math.trunc((sx * Math.abs(uz)) / 1_024);
  if (open(x, day.z)) day.x = x;
  const z =
    day.z +
    Math.trunc((uz * day.roll) / 10_240) +
    Math.trunc((sz * Math.abs(ux)) / 1_024);
  if (open(day.x, z)) day.z = z;
  const bumped = day.x !== x || day.z !== z;
  const up = parkHeight(day.x, day.z) - parkHeight(from.x, from.z);
  const left = day.roll * day.roll - fall * up;
  if (up > 0 && left < slowest * slowest) {
    if (!walled && day.dir >= 0) {
      // Pushed up it, a foot at a time.
      day.roll = 2 * slowest;
      return;
    }
    // Not enough to get up it: back down the way they came.
    Object.assign(day, from);
    day.rollDir = (day.rollDir + 8) % 16;
    day.roll = slowest;
    return;
  }
  day.roll = root(Math.max(0, left));
  if (bumped) day.roll = Math.trunc((day.roll * 9) / 10);
  const lip = lipBetween(from, day);
  if (lip === null || day.gait === 2) return;
  // Over the lip: the part of the way that goes out over it comes back, and the part along it goes on.
  const [ox, oz] = lip.out;
  const out = Math.trunc((ux * ox + uz * oz) / 1_024);
  const speed = day.roll;
  Object.assign(day, from);
  day.rollDir = nearest(
    ux - Math.trunc((2 * out * ox) / 1_024),
    uz - Math.trunc((2 * out * oz) / 1_024),
  );
  if (speed < airborne) return;
  const rise = Math.min(highest, Math.trunc((speed * out) / 1_024));
  day.air = {
    along: Math.trunc((speed * uz) / 1_024),
    at: day.tick,
    high: Math.trunc((rise * rise) / fall),
    long: Math.max(8, Math.trunc((rise * 184) / 1_000)),
    out: lip.out,
    speed,
  };
}
