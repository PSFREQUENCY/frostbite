import { aboardFloor } from "../rules/constants.ts";
import { flatPlaces, inFlat } from "../rules/flats.ts";
import { nearest, openTo, spots, type Spot } from "../rules/places.ts";
import { beatOf } from "../rules/story.ts";
import type { DayState } from "../rules/types.ts";
import { flatHeight } from "./flat-height.ts";
import { floorHeight } from "./floors.ts";
import { hillAt } from "./hill.ts";
import { hostTalking } from "./hostess.ts";
import { standAt } from "./stand.ts";

// Who stands at the island's places, and which of them the hero is talking to: whoever has a talk, an offer, a gig or a crew to join, but
// for the places that are a thing and not a person (a laptop, an elevator, a stair).
const things = new Set([
  "bazaar-stairs",
  "bazaar-up",
  "cave-mouth",
  "cave-out",
  "dash",
  "dash-desk",
  "dh-drop-3",
  "dog",
  "emitter",
  "haus-garden",
  "haus-home",
  "haus-pool",
  "partner",
  "vr-stream",
  "wallet",
]);
export const people: readonly Spot[] = spots.filter(
  (spot) =>
    (spot.kind === "offer" ||
      spot.kind === "talk" ||
      spot.kind === "recruit" ||
      spot.kind === "fence" ||
      spot.kind === "gig") &&
    !spot.id.startsWith("till-") &&
    !spot.id.startsWith("haus-lift-") &&
    // The visitors aboard a saucer are its own (`saucer-deck.ts`).
    spot.floor !== aboardFloor &&
    !things.has(spot.id),
);
// Up on a floor (Haus De Savage, ADOR's gallery, a saucer's deck) they stand on it; on the street, on the ground.
export const groundOf = (spot: Spot, x: number, z: number): number =>
  (spot.floor ?? 0) > 0 ? floorHeight(spot.floor ?? 0) : hillAt(x, z);

export interface Standing {
  // How much taller they stand than most (metres), for the camera to look up at them.
  readonly high?: number;
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
const standing = (spot: Spot): Standing => {
  const { x, z } = standAt(spot);
  return { id: spot.id, x, y: groundOf(spot, x, z), z };
};
// Everybody standing within reach of a point today.
export const peopleNear = (
  day: DayState,
  x: number,
  z: number,
  reach = 9,
): readonly Standing[] =>
  people
    .filter(
      (spot) =>
        Math.abs(spot.x / 100 - x) < reach &&
        Math.abs(spot.z / 100 - z) < reach &&
        openTo(spot, day),
    )
    .map(standing);

// And the things that stand at the places: whatever is there to be used rather than talked to.
const standalone = new Set<Spot["kind"]>([
  "faucet",
  "freezer",
  "gig",
  "locker",
  "loot",
  "offer",
  "parked",
  "rebrand",
  "ride",
  "tool",
]);
export const thingsNear = (
  day: DayState,
  x: number,
  z: number,
  reach = 6,
): readonly { readonly x: number; readonly z: number }[] =>
  spots
    .filter(
      (spot) =>
        standalone.has(spot.kind) &&
        Math.abs(spot.x / 100 - x) < reach &&
        Math.abs(spot.z / 100 - z) < reach &&
        openTo(spot, day),
    )
    .map((spot) => ({ x: spot.x / 100, z: spot.z / 100 }));

export const beatNear = (day: DayState, x: number, z: number) => {
  const at = beatOf(day)?.at;
  return at === undefined || Math.hypot(at.x / 100 - x, at.z / 100 - z) > 9
    ? []
    : [{ high: 2.3, r: 0.95, x: at.x / 100, z: at.z / 100 }];
};

// Whoever is at home in the flat the hero has climbed into.
export function hostOf(day: DayState): Standing | null {
  const { flat } = day;
  if (flat === null || flat.home === "empty") return null;
  const [u, w] = flatPlaces.host[flat.home];
  const { x, z } = inFlat(flat, u, w);
  return {
    id: `host-${flat.id}`,
    x: x / 100,
    y: hillAt(flat.out.x / 100, flat.out.z / 100) + flatHeight(flat),
    z: z / 100,
  };
}
// Who the hero is talking to now, or null: nobody, or a thing.
export function speakerOf(day: DayState): Standing | null {
  if (day.talk === null) return null;
  if (day.flat !== null) return hostOf(day);
  const host = hostTalking(day);
  if (host !== null)
    return { ...host, high: 0.27, id: "mirinda", y: hillAt(host.x, host.z) };
  if (day.talk === "beat") {
    const at = beatOf(day)?.at;
    if (at === undefined) return null;
    const { x, z } = standAt(at);
    return { id: "beat", x, y: hillAt(x, z), z };
  }
  const spot = nearest(day);
  return spot === null || !people.includes(spot) ? null : standing(spot);
}
