import { bodyRadius } from "./constants.ts";
import type { Box } from "./rooms.ts";
import type { Spot } from "./spot.ts";
import type { Point } from "./types.ts";

// Nakasato Airport, on land won from the sea off the island's east shore (south of Mount WAGMI) and joined to the Meme Market's middle
// street by a causeway:
// an apron for feet and wheels with the terminal's check-in hall at its west side and the heliport, where the helicopter stands (and
// where one turned round in the fog is brought back to), and the runway along its east side. The planes are only to look at; the
// terminal's desk sells a sightseeing flight over the city (`venues.ts`'s activities). A draft for the owner.
export const airport: Box = { x0: 37_000, x1: 40_000, z0: 14_000, z1: 32_000 };
export const causeway: Box = { x0: 35_900, x1: 37_100, z0: 17_500, z1: 18_500 };
// Where the runway runs (east of the apron), for the view.
export const runway: Box = { x0: 38_700, x1: 39_800, z0: 14_400, z1: 31_600 };
export const heliport: Point = { x: 38_000, z: 20_500 };

// How far in from the causeway's edges its stone rails stand.
const parapet = 90;
const within = (box: Box, x: number, z: number, margin = 0): boolean =>
  x >= box.x0 + margin &&
  x <= box.x1 - margin &&
  z >= box.z0 + margin &&
  z <= box.z1 - margin;
// Where feet and wheels may go: the apron and the runway, and the causeway to them.
export const onAirport = (x: number, z: number): boolean =>
  within(airport, x, z, bodyRadius) ||
  (x >= causeway.x0 &&
    x <= causeway.x1 &&
    z >= causeway.z0 + parapet &&
    z <= causeway.z1 - parapet);
// All of it, which boats keep off.
export const airportLand = (x: number, z: number): boolean =>
  within(airport, x, z) || within(causeway, x, z);

export const airportSites: readonly Spot[] = [
  {
    id: "airport-desk",
    kind: "talk",
    label: "Nakasato Air's desk",
    node: "do-flight",
    x: 37_800,
    z: 17_000,
  },
];
