import { bodyRadius } from "./constants.ts";
import type { Draft, Point } from "./types.ts";

// ADOR, the glass mall in the Exchange borough (`venues.ts` places its round hall): two floors of stores round an open atrium, with a
// pair of escalators between them. Everything is in centimetres from the hall's middle, east +x and south (toward its doorway) +z. The
// hall is cut into eight sectors, one round each even compass heading (0 east, 2 south-east, 4 south and on), with a glass wall on each
// odd heading between them. On the ground floor the south sector is the way in from the doorway; every other sector, on both floors, is
// a store: a glass front with a doorway in its middle, a display either side of the aisle, and a counter across the back with someone
// behind it. Upstairs (floor 1, which the view lifts a storey) the gallery runs round the atrium's open middle behind a glass rail. The
// escalators run north from the atrium floor to the gallery: the west one carries the hero up, the east one down. The view draws the
// same numbers (`view/mall.ts`).
export const adorMiddle: Point = { x: 21_100, z: 14_900 };
export const gallery = 1;
export const hallRadius = 1_780;
export const storeFront = 970;
export const doorHalf = 150;
const shell = 20;
export const displays = {
  from: 1_170,
  inner: 220,
  outer: 420,
  to: 1_290,
} as const;
export const counterLine = 1_460;
export const clerkLine = 1_530;
export const atriumVoid = 600;
// ADOR's guide desk in the middle of the atrium, where the hall's own talk is (`places.ts`).
export const guideDesk: Point = { x: 0, z: -600 };
const deskHalf = 80;
export const laneTop = -480;
export const laneBottom = 213;
export const laneHalf = 40;
export const footHalf = 100;
const capLength = 100;
const changeAt = 150;
export const carry = 6;
export interface Escalator {
  readonly up: boolean;
  readonly x: number;
}
export const escalators: readonly Escalator[] = [
  { up: true, x: -495 },
  { up: false, x: 495 },
];

// The middles of the eight sectors (the even compass headings) and the walls between them (the odd ones), as whole-number steps of
// 1,024 (`move.ts`'s `units`).
type Unit = readonly [number, number];
export type Sector = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const middles: readonly [
  Unit,
  Unit,
  Unit,
  Unit,
  Unit,
  Unit,
  Unit,
  Unit,
] = [
  [1_024, 0],
  [724, 724],
  [0, 1_024],
  [-724, 724],
  [-1_024, 0],
  [-724, -724],
  [0, -1_024],
  [724, -724],
];
const walls: readonly Unit[] = [
  [946, 392],
  [392, 946],
  [-392, 946],
  [-946, 392],
  [-946, -392],
  [-392, -946],
  [392, -946],
  [946, -392],
];
const along = ([ux, uz]: Unit, dx: number, dz: number): number =>
  Math.trunc((dx * ux + dz * uz) / 1_024);
const across = ([ux, uz]: Unit, dx: number, dz: number): number =>
  Math.trunc((dz * ux - dx * uz) / 1_024);

// The sector a point is in, and its middle's step.
function sectorAt(dx: number, dz: number): { index: number; unit: Unit } {
  let best = { index: 0, unit: middles[0] };
  let most = -Infinity;
  middles.forEach((unit, index) => {
    const out = along(unit, dx, dz);
    if (out > most) [most, best] = [out, { index, unit }];
  });
  return best;
}
// Whether a body here would touch a wall, a store's front beside its doorway, a display, a counter or the guide desk.
function walled(floor: number, dx: number, dz: number): boolean {
  const r = bodyRadius;
  if (
    walls.some(
      (unit) =>
        along(unit, dx, dz) >= storeFront - shell - r &&
        Math.abs(across(unit, dx, dz)) <= shell + r,
    )
  )
    return true;
  const { index, unit } = sectorAt(dx, dz);
  if (floor === gallery || index !== 2) {
    const out = along(unit, dx, dz);
    const side = Math.abs(across(unit, dx, dz));
    if (Math.abs(out - storeFront) <= shell + r && side > doorHalf - r)
      return true;
    if (out >= counterLine - r) return true;
    if (
      out >= displays.from - r &&
      out <= displays.to + r &&
      side >= displays.inner - r &&
      side <= displays.outer + r
    )
      return true;
  }
  return (
    floor !== gallery &&
    Math.abs(dx - guideDesk.x) <= deskHalf + r &&
    Math.abs(dz - guideDesk.z) <= deskHalf + r
  );
}
// The escalator whose footprint (balustrades and all, a body's width round) a point is in, if any; and whether it is on its steps,
// where the floor below may only climb so far and the gallery only come down so far, so each end is entered from its own floor.
const footprintAt = (dx: number, dz: number): Escalator | undefined =>
  escalators.find(
    (lane) =>
      Math.abs(dx - lane.x) <= footHalf + bodyRadius &&
      dz >= laneTop - bodyRadius &&
      dz <= laneBottom + bodyRadius,
  );
const onSteps = (floor: number, dx: number, dz: number, lane: Escalator) =>
  Math.abs(dx - lane.x) <= laneHalf &&
  (floor === gallery
    ? dz <= laneBottom - capLength
    : dz >= laneTop + capLength);
const within = (x: number, z: number): readonly [number, number] | null => {
  const [dx, dz] = [x - adorMiddle.x, z - adorMiddle.z];
  return dx * dx + dz * dz <= hallRadius * hallRadius ? [dx, dz] : null;
};

// Where feet may be on the ground floor: anywhere outside ADOR's hall, and inside it clear of every wall and on the escalators' steps.
export function adorGround(x: number, z: number): boolean {
  const at = within(x, z);
  if (at === null) return true;
  const [dx, dz] = at;
  const lane = footprintAt(dx, dz);
  return lane === undefined ? !walled(0, dx, dz) : onSteps(0, dx, dz, lane);
}
// Where feet may be on the gallery: inside the hall, round the atrium's rail, and on the escalators' steps.
export function adorGallery(x: number, z: number): boolean {
  const at = within(x, z);
  if (at === null) return false;
  const [dx, dz] = at;
  const lane = footprintAt(dx, dz);
  if (lane !== undefined) return onSteps(gallery, dx, dz, lane);
  return (
    dx * dx + dz * dz >= (atriumVoid + bodyRadius) ** 2 &&
    !walled(gallery, dx, dz)
  );
}
// The escalator a point is on the steps of (either floor), if any.
export const laneAt = (x: number, z: number): Escalator | undefined => {
  const [dx, dz] = [x - adorMiddle.x, z - adorMiddle.z];
  return escalators.find(
    (lane) =>
      Math.abs(dx - lane.x) <= laneHalf &&
      dz >= laneTop - bodyRadius &&
      dz <= laneBottom + bodyRadius,
  );
};
// How far up a storey an escalator has carried a point on its steps, in thousandths (0 at its foot); null off the steps.
export function riseAt(x: number, z: number): number | null {
  if (laneAt(x, z) === undefined) return null;
  const climbed = laneBottom - (z - adorMiddle.z);
  return Math.max(
    0,
    Math.min(1_000, Math.trunc((climbed * 1_000) / (laneBottom - laneTop))),
  );
}

// Each tick on an escalator's steps on foot: the steps carry the hero along, and near the top or the foot the floor changes.
export function escalatorTick(day: Draft): void {
  if (day.ride !== "foot") return;
  const lane = laneAt(day.x, day.z);
  if (lane === undefined) return;
  const z = day.z + (lane.up ? -carry : carry);
  if (day.floor === gallery ? adorGallery(day.x, z) : adorGround(day.x, z))
    day.z = z;
  const dz = day.z - adorMiddle.z;
  if (day.floor === 0 && dz <= laneTop + changeAt) day.floor = gallery;
  else if (day.floor === gallery && dz >= laneBottom - changeAt) day.floor = 0;
}
// A point a number of centimetres out along a sector's middle (and across it, toward the next sector clockwise), in the city.
export const outAlong = (sector: Sector, out: number, side = 0): Point => {
  const [ux, uz] = middles[sector];
  return {
    x: adorMiddle.x + Math.trunc((ux * out - uz * side) / 1_024),
    z: adorMiddle.z + Math.trunc((uz * out + ux * side) / 1_024),
  };
};
// Whether a point is inside ADOR's hall (either floor), for the page's note and the view.
export const inAdor = (x: number, z: number): boolean => within(x, z) !== null;
