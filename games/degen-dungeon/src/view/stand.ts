import { adorMiddle, counterLine, inAdor, storeFront } from "../rules/ador.ts";
import { roomAt } from "../rules/rooms.ts";
import type { Spot } from "../rules/spot.ts";
import { metres } from "./city.ts";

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
  const shop = roomAt(spot.x, spot.z);
  const back = shop === null ? 0 : shop.north ? 1.9 : -1.9;
  return {
    x: metres(spot.x) + (shop === null ? 1.4 : 0),
    z: metres(spot.z) + (shop === null ? -1.4 : back),
  };
}
