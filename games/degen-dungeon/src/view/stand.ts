import { adorMiddle, counterLine, inAdor, storeFront } from "../rules/ador.ts";
import { roomAt } from "../rules/rooms.ts";
import type { Spot } from "../rules/spot.ts";
import { block, lots } from "../rules/constants.ts";
import { kerbFacing } from "../rules/kerbs.ts";
import { units } from "../rules/move.ts";
import { venueAt } from "../rules/venues.ts";
import { metres } from "./city.ts";

// How far a coordinate is from the buildings' faces beside the street it is in (centimetres), or null in a lot.
const fromWall = (value: number): number | null => {
  const local = ((value % block) + block) % block;
  if (lots.some(([near, far]) => local >= near && local <= far)) return null;
  return Math.min(...lots.flat().map((face) => Math.abs(local - face)));
};
// Whether a place is on a pavement, three metres wide along the buildings, and not at a crossing.
const onPavement = (x: number, z: number): boolean => {
  const [across, along] = [fromWall(x), fromWall(z)];
  if ((across === null) === (along === null)) return false;
  return (across ?? along ?? 0) <= 310 && venueAt(x, z) === null;
};

// Where the person at a place stands (metres): a shop's clerk behind the counter, toward the back wall; anyone else beside their spot.
export function standAt(spot: Pick<Spot, "x" | "z">): {
  readonly x: number;
  readonly z: number;
} {
  // In ADOR, a store's clerk stands behind the counter, the guide behind the desk, and anyone else right where they are.
  if (inAdor(spot.x, spot.z)) {
    const [dx, dz] = [spot.x - adorMiddle.x, spot.z - adorMiddle.z];
    const out = Math.hypot(dx, dz);
    const step = out > counterLine ? 70 : out < storeFront - 200 ? 130 : 0;
    return {
      x: metres(spot.x + (dx / out) * step),
      z: metres(spot.z + (dz / out) * step),
    };
  }
  // At the kerb, whoever it is stands on the pavement beside their spot, never out in the road.
  if (onPavement(spot.x, spot.z)) {
    const [east, south] = units[kerbFacing(spot)] ?? [0, 1_024];
    return {
      x: metres(spot.x) + (Math.abs(south) / 1_024) * 1.4 - east / 1_024,
      z: metres(spot.z) - (Math.abs(east) / 1_024) * 1.4 - south / 1_024,
    };
  }
  const shop = roomAt(spot.x, spot.z);
  const back = shop === null ? 0 : shop.north ? 1.9 : -1.9;
  return {
    x: metres(spot.x) + (shop === null ? 1.4 : 0),
    z: metres(spot.z) + (shop === null ? -1.4 : back),
  };
}
