import { step } from "../rules/geometry.ts";
import { doorAt, ring, rooms, turnTo, type Where } from "./street.ts";

// The player walking: where they are (the ring of the town, inside a store, at home), which way they face (a yaw, as the bodies turn),
// and whether they are moving. The stick walks them as the camera sees it: in town the camera stands toward the plaza looking out at
// the fronts, so up walks toward the fronts, down toward the plaza, and left and right go round the ring, which never ends; indoors up
// walks toward the back wall.

export interface Walker {
  where: Where;
  store: number;
  x: number;
  z: number;
  yaw: number;
  moving: boolean;
}

export const walkSpeed = 3.4;

// Which way the camera looks from behind the walker (an angle in the ground plane: x is cos, z is sin).
export const lookOf = (walker: Walker): number =>
  walker.where === "town" ? Math.atan2(walker.z, walker.x) : -Math.PI / 2;

export function createWalker(): Walker {
  const made: Walker = {
    moving: false,
    store: 0,
    where: "town",
    x: 0,
    yaw: 0,
    z: 0,
  };
  outside(made, 0);
  return made;
}

export function walk(walker: Walker, stick: number, dt: number): void {
  if (stick < 0 || stick > 7) {
    walker.moving = false;
    return;
  }
  const [sx, sz] = step(stick);
  const look = lookOf(walker);
  // Right on the screen and up the screen, in the ground plane.
  const rx = -Math.sin(look);
  const rz = Math.cos(look);
  const dx = (rx * sx - Math.cos(look) * sz) / 1_000;
  const dz = (rz * sx - Math.sin(look) * sz) / 1_000;
  const pace = walkSpeed * Math.min(dt, 0.25);
  let x = walker.x + dx * pace;
  let z = walker.z + dz * pace;
  if (walker.where === "town") {
    const radius = Math.max(ring.inner, Math.min(ring.outer, Math.hypot(x, z)));
    const angle = Math.atan2(z, x);
    x = Math.cos(angle) * radius;
    z = Math.sin(angle) * radius;
  } else {
    const box = rooms[walker.where];
    x = Math.max(box.minX, Math.min(box.maxX, x));
    z = Math.max(box.minZ, Math.min(box.maxZ, z));
  }
  walker.x = x;
  walker.z = z;
  walker.yaw = Math.atan2(dx, dz);
  walker.moving = true;
}

// Tap to walk: steps the walker round the ring toward the door at `angle`, along the shortest way, and true once they stand at it.
export function walkTo(walker: Walker, angle: number, dt: number): boolean {
  const here = Math.atan2(walker.z, walker.x);
  const radius = Math.hypot(walker.x, walker.z);
  const turn = turnTo(here, angle);
  const out = ring.doors - 0.4 - radius;
  const left = Math.hypot(turn * radius, out);
  if (left < 0.3) {
    walker.moving = false;
    return true;
  }
  const share = Math.min(walkSpeed * Math.min(dt, 0.25), left) / left;
  const along = here + turn * share;
  const reach = radius + out * share;
  const x = Math.cos(along) * reach;
  const z = Math.sin(along) * reach;
  walker.yaw = Math.atan2(x - walker.x, z - walker.z);
  walker.x = x;
  walker.z = z;
  walker.moving = true;
  return false;
}

// Puts the walker somewhere, standing, facing `yaw`.
export function arrive(
  walker: Walker,
  where: Where,
  x: number,
  z: number,
  yaw: number,
  store = walker.store,
): void {
  walker.where = where;
  walker.store = store;
  walker.x = x;
  walker.z = z;
  walker.yaw = yaw;
  walker.moving = false;
}

// Out on the pavement in front of a front's door, facing the plaza.
export function outside(walker: Walker, front: number): void {
  const [x, z] = doorAt(front);
  const inward = Math.atan2(-x, -z);
  arrive(walker, "town", x * 0.95, z * 0.95, inward);
}

// In through the door of a room, facing in.
export function inside(walker: Walker, where: Where, store = 0): void {
  arrive(walker, where, 0, 3.6, Math.PI, store);
}
