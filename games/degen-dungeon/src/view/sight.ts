import {
  adorMiddle,
  counterLine,
  doorHalf,
  gallery,
  middles,
  storeFront,
} from "../rules/ador.ts";
import { aboardFloor, island } from "../rules/constants.ts";
import { flatDeep, flatFrame, flatHalf } from "../rules/flats.ts";
import { onFurniture } from "../rules/furniture.ts";
import { haus, trunkRadius } from "../rules/haus.ts";
import { roomAt } from "../rules/rooms.ts";
import { statues } from "../rules/statues.ts";
import type { DayState } from "../rules/types.ts";
import { venueAt } from "../rules/venues.ts";
import { onLand } from "../rules/world.ts";
import type { Vec } from "./camera.ts";
import { halfAt, highAt } from "./cave-shell.ts";
import { flatHeight } from "./flat-height.ts";
import { storeyHeight } from "./haus-floors.ts";
import { hillAt } from "./hill.ts";
import { roofAt } from "./lots.ts";
import { solids } from "./pavement.ts";
import { deckHeight } from "./saucer-deck.ts";

// What a camera cannot see through or stand in, wherever the hero is: the walls of buildings, shops, landmarks, ADOR's stores, a flat, a
// saucer, Haus De Savage's trunk, the caves and the oldest tunnel, with their ceilings and floors, and the furniture. All in metres, read
// from the same maps the rules walk by.
export type Solid = (x: number, y: number, z: number) => boolean;
export interface Body {
  readonly high: number;
  readonly r: number;
  readonly x: number;
  readonly z: number;
}
const wide = island / 100;
const cm = (metres: number): number => Math.round(metres * 100);

// ADOR: its glass walls between the stores and across their fronts, the counters, and the floor between its two storeys.
const partings = middles.map(([,], k) => ((k + 0.5) * Math.PI) / 4);
function inStores(x: number, up: number, z: number): boolean {
  const [dx, dz] = [cm(x) - adorMiddle.x, cm(z) - adorMiddle.z];
  const out = Math.hypot(dx, dz);
  const upstairs = up > storeyHeight - 0.3;
  if (upstairs && up < storeyHeight + 0.2 && out > 600) return true;
  if (up > storeyHeight * 2 - 0.4) return true;
  if (out > 1_730) return true;
  const angle = Math.atan2(dz, dx);
  const wall = partings.some((at) => {
    const off = angle - at;
    return Math.cos(off) > 0 && Math.abs(Math.sin(off)) * out < 30;
  });
  if (out > storeFront - 20 && wall) return true;
  const sector = Math.round((angle * 4) / Math.PI);
  // (The way in from the street, on the ground floor, has no front.)
  if (sector === 2 && !upstairs) return false;
  const off = angle - (sector * Math.PI) / 4;
  const [along, side] = [Math.cos(off) * out, Math.abs(Math.sin(off)) * out];
  if (Math.abs(along - storeFront) < 28 && side > doorHalf - 15) return true;
  const floor = upstairs ? storeyHeight : 0;
  return along > counterLine - 40 && along < 1_520 && up < floor + 1.2;
}
// The furniture that stands as high as a head: shelves, cabinets, machines.
const tall = ["arcade", "bodega", "gas", "hardware", "library", "laundry"];
function inTown(x: number, y: number, z: number): boolean {
  if (x < 0 || z < 0 || x > wide || z > wide) return false;
  const up = y - hillAt(x, z);
  const [a, b] = [cm(x), cm(z)];
  const shop = roomAt(a, b);
  if (shop !== null) {
    const { room } = shop;
    const near = Math.min(a - room.x0, room.x1 - a, b - room.z0, room.z1 - b);
    // Its walls, but for the doorway.
    if (near < 25 && !(a > shop.door.x0 && a < shop.door.x1)) return true;
    const high = tall.includes(shop.kind) ? 1.9 : 1.15;
    return up > 3 || (up < high && onFurniture(a, b));
  }
  const hall = venueAt(a, b);
  if (hall !== null && !hall.open) {
    if (hall.kind === "store") return inStores(x, up, z);
    const high = tall.includes(hall.kind) ? 2 : 1.2;
    return up > 6.8 || (up < high && onFurniture(a, b));
  }
  if (onLand(a, b)) return false;
  return up < (roofAt(x, z) ?? Infinity) + 0.3;
}
const statuary: readonly Body[] = statues.map((at) => ({
  high: 5,
  r: 1.5,
  x: at.x / 100,
  z: at.z / 100,
}));
const posts: readonly Body[] = [
  ...solids.map((one) => ({ ...one, high: 3.4 })),
  ...statuary,
];

// The solid things round the hero on a day.
export function solidsOf(day: DayState): Solid {
  const { flat } = day;
  if (flat !== null) {
    const { x, z } = flat.out;
    const floor = hillAt(x / 100, z / 100) + flatHeight(flat);
    return (px, py, pz) => {
      const [u, w] = flatFrame(flat, { x: px * 100, z: pz * 100 });
      return (
        Math.abs(u) > flatHalf - 15 ||
        w < 12 ||
        w > flatDeep - 15 ||
        py < floor + 0.15 ||
        py > floor + 2.45
      );
    };
  }
  if (day.floor === aboardFloor)
    return (x, y, z) =>
      y < deckHeight + 0.2 || Math.hypot(x - day.x / 100, z - day.z / 100) > 9;
  if (day.x >= 119_600 && day.x <= 142_400)
    return (x, y, z) =>
      Math.abs(z - 60) > halfAt(x) - 0.5 ||
      y - hillAt(x, z) > highAt(x) - 0.5 ||
      y - hillAt(x, z) < 0.15;
  if (day.gate > 0)
    return (x, y, z) =>
      y < 0.15 || (z > -71 && z < 0 && Math.hypot(x - 240, y - 2) > 3.6);
  if (day.floor > gallery) {
    const floor = day.floor * storeyHeight;
    return (x, y, z) =>
      y < floor + 0.2 ||
      y > floor + storeyHeight - 0.5 ||
      Math.hypot(x - haus.x / 100, z - haus.z / 100) < trunkRadius / 100 + 0.3;
  }
  return inTown;
}

// Whether a camera could stand at a point: clear of every wall by a little, of the awnings, signs and balconies along the fronts higher up,
// and of the lamps and trees along the kerbs.
export function standable(
  [x, y, z]: Vec,
  solid: Solid,
  bodies: readonly Body[] = [],
): boolean {
  const up = y - hillAt(x, z);
  const room = solid === inTown && up > 2.3 && up < 12 ? 1.3 : 0.25;
  for (const [a, b] of [
    [0, 0],
    [room, 0],
    [-room, 0],
    [0, room],
    [0, -room],
  ] as const)
    if (
      solid(x + a, y, z + b) &&
      // (Indoors there are no awnings to keep clear of.)
      (room < 1 ||
        (a === 0 && b === 0) ||
        solid(x + a / 5, y, z + b / 5) ||
        roomAt(cm(x), cm(z)) === null)
    )
      return false;
  const hit = (one: Body): boolean =>
    Math.abs(one.x - x) < one.r + 0.35 &&
    Math.abs(one.z - z) < one.r + 0.35 &&
    up < one.high;
  return !posts.some(hit) && !bodies.some(hit);
}

// Whether there is nothing between two points: from someone's face to the camera. What is within half a metre of the face (a wall at
// their back, the counter before them) is theirs.
export function sees(
  face: Vec,
  camera: Vec,
  solid: Solid,
  bodies: readonly Body[] = [],
): boolean {
  const [dx, dy, dz] = [
    camera[0] - face[0],
    camera[1] - face[1],
    camera[2] - face[2],
  ];
  const far = Math.hypot(dx, dy, dz);
  const steps = Math.ceil(far / 0.18);
  for (let k = 1; k <= steps; k += 1) {
    const part = k / steps;
    if (part * far < 0.45) continue;
    if (solid(face[0] + dx * part, face[1] + dy * part, face[2] + dz * part))
      return false;
  }
  const flat = dx * dx + dz * dz;
  const between = (one: Body): boolean => {
    const part = Math.min(
      1,
      Math.max(
        0,
        ((one.x - face[0]) * dx + (one.z - face[2]) * dz) /
          Math.max(0.01, flat),
      ),
    );
    const [px, pz] = [face[0] + dx * part, face[2] + dz * part];
    const y = face[1] + dy * part - hillAt(px, pz);
    return (
      Math.hypot(one.x - px, one.z - pz) < one.r &&
      y < one.high &&
      Math.hypot(one.x - face[0], one.z - face[2]) > 0.3
    );
  };
  return !statuary.some(between) && !bodies.some(between);
}
