import { airportLand, causeway } from "./airport.ts";
import { bodyRadius, fogLine, island, tunnel } from "./constants.ts";
import { haus, isletLand, isletRadius } from "./haus.ts";
import { onMountain } from "./mountain.ts";
import type { DayState } from "./types.ts";
import { inSky, onStreet } from "./world.ts";

// Swimming: whoever walks off the island's edge, the airport's or the islet's is in the sea, and swims: slower than they walk, as far out as a
// boat goes, and short of the fog. They climb out wherever they reach land. A draft for the owner.
export const swimTenths = 7;
// Nobody goes over a bridge's rail, nor in at the tunnel but by its door.
const rail = 60;
export const swims = (x: number, z: number): boolean =>
  inSky(x, z) &&
  z > fogLine + bodyRadius &&
  (x < bodyRadius ||
    z < bodyRadius ||
    x > island - bodyRadius ||
    z > island - bodyRadius) &&
  !(
    x > causeway.x0 &&
    x < causeway.x1 &&
    z > causeway.z0 - rail &&
    z < causeway.z1 + rail
  ) &&
  !(x > tunnel.x0 - rail && x < tunnel.x1 + rail && z < 0) &&
  (x - haus.x) ** 2 + (z - haus.z) ** 2 >= (isletRadius - bodyRadius) ** 2;
// Whether a point is water and no land at all.
export const inWater = (x: number, z: number): boolean =>
  swims(x, z) &&
  !onStreet(x, z) &&
  !airportLand(x, z) &&
  !isletLand(x, z) &&
  !onMountain(x, z);
export const swimming = (
  day: Pick<DayState, "floor" | "level" | "ride" | "x" | "z">,
): boolean =>
  day.ride === "foot" &&
  day.floor === 0 &&
  day.level === 0 &&
  inWater(day.x, day.z);
