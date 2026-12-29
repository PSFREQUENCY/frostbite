import { Matrix4, Quaternion, Vector3 } from "three";

import type { Room } from "../rules/rooms.ts";
import type { Facing } from "./shop-furniture.ts";

// A room's own frame, and where a point of it is in the city (metres): across from its left wall, out from its back wall; and which way
// is out of its door.
export const frameOf = (room: Room) => {
  const out = room.north ? -1 : 1;
  const back = (room.north ? room.room.z1 : room.room.z0) / 100;
  return {
    out,
    toX: (u: number) => room.room.x0 / 100 + u,
    toZ: (w: number) => back + out * w,
  };
};
// How deep a room is, and how far out its front wall stands (metres).
export const depth = 11.2;
export const front = 12.6;

const up = new Vector3(0, 1, 0);
const one = new Vector3(1, 1, 1);
export const turnOf = (room: Room, facing: Facing): number => {
  const ahead = room.north ? Math.PI : 0;
  return facing === "f"
    ? ahead
    : facing === "b"
      ? ahead + Math.PI
      : facing === "r"
        ? Math.PI / 2
        : -Math.PI / 2;
};
// Something standing in a room.
export function standIn(
  room: Room,
  u: number,
  w: number,
  facing: Facing = "f",
  y = 0,
): Matrix4 {
  const { toX, toZ } = frameOf(room);
  return new Matrix4().compose(
    new Vector3(toX(u), y, toZ(w)),
    new Quaternion().setFromAxisAngle(up, turnOf(room, facing)),
    one,
  );
}
