import { aboardFloor, deckRadius } from "./constants.ts";
import { beams, invading } from "./invasion.ts";
import type { Spot } from "./spot.ts";
import type { DayState, Point } from "./types.ts";

// Inside a saucer. Beamed up, the hero stands in the middle of a round deck, high over the crossing (`aboardFloor`). Across from the
// beam stands the envoy, who in the alarm asks what the hero brings (peace, a trade or going quietly), and on later days a visitor who
// asks the same as a friend; to one side is the visitors' stall, selling three things from far away, and to the other the pad that beams
// the hero back down. Where they stand is a draft for the owner.
export const envoyAt: Point = { x: 0, z: -700 };
export const stallAt: Point = { x: 700, z: 300 };
// How far round the stall its counter stands, and where a buyer does.
const stallReach = 145;
// How far round the envoy's podium.
const podiumReach = 145;
// Before the podium, for whoever talks to the one on it.
const callerAt: Point = { x: envoyAt.x, z: envoyAt.z + 170 };
const buyerAt: Point = { x: stallAt.x - 170, z: stallAt.z };
export const padAt: Point = { x: -700, z: 300 };

const deckSpot = (
  index: number,
  beam: Point,
  at: Point,
  id: string,
  label: string,
  node: string,
  when?: (day: Pick<DayState, "day" | "done" | "tick">) => boolean,
): Spot => ({
  floor: aboardFloor,
  id: `${id}-${String(index)}`,
  kind: "talk",
  label,
  node,
  x: beam.x + at.x,
  z: beam.z + at.z,
  ...(when === undefined ? {} : { when }),
});

export const deckSites: readonly Spot[] = beams.flatMap((beam, index) => [
  deckSpot(index, beam, callerAt, "envoy", "The envoy", "abduction", invading),
  deckSpot(
    index,
    beam,
    callerAt,
    "visitor",
    "A visitor",
    "visit",
    (day) => !invading(day),
  ),
  deckSpot(index, beam, buyerAt, "alien-stall", "Star stall", "alien-stall"),
  deckSpot(index, beam, padAt, "alien-pad", "Beam-down pad", "alien-pad"),
]);

type Answer = { readonly does?: string; readonly to?: string };
export const deckNodes: Readonly<Record<string, readonly Answer[]>> = {
  "alien-pad": [{ does: "saucer-down" }, {}],
  "alien-stall": [
    { does: "mall-starmap", to: "alien-stall" },
    { does: "mall-moonrock", to: "alien-stall" },
    { does: "mall-gum", to: "alien-stall" },
    {},
  ],
};

// Whether a point is on a saucer's deck (inside its rim of consoles, and not in the stall's counter or the podium), for walking there.
export const onDeck = (x: number, z: number): boolean =>
  beams.some(
    (beam) =>
      (beam.x - x) ** 2 + (beam.z - z) ** 2 <= (deckRadius - 150) ** 2 &&
      (beam.x + stallAt.x - x) ** 2 + (beam.z + stallAt.z - z) ** 2 >=
        stallReach ** 2 &&
      (beam.x + envoyAt.x - x) ** 2 + (beam.z + envoyAt.z - z) ** 2 >=
        podiumReach ** 2,
  );
