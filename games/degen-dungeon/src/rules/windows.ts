import { roll, saltOf } from "./coin.ts";
import { visionTicks } from "./constants.ts";
import {
  enterFlat,
  flatBehind,
  flatPlaceAt,
  leaveFlat,
  type Home,
} from "./flats.ts";
import { heated } from "./heat.ts";
import type { Draft } from "./types.ts";

// The windows up a building's wall: wherever the hero clings there is one in reach, one for every four metres along a wall at each
// storey. It opens, and the hero climbs in to the flat behind it (`flats.ts`). Who lives there is the day's luck (its seed): a neighbour
// who shares a snack (frost vision back), an artist who lets them sketch the view (respect), or nobody, in an empty flat with a little
// something under its floorboards. Now and then somebody at home shuts the window on them instead (a little heat), once, and it stays shut.
export type Inside = Home | "shut";
const insides: readonly Inside[] = ["snack", "loft", "empty", "shut"];
export const snackVision = 120;
export const loftRep = 6;
export const shutHeat = 40;
export const floorboardDun = 15;
const span = 400;

export const windowOf = (day: Pick<Draft, "level" | "x" | "z">): string =>
  `window-${String(Math.floor(day.x / span))}-${String(Math.floor(day.z / span))}-${String(day.level)}`;
export const insideOf = (seed: number, id: string): Inside =>
  insides[roll(seed, saltOf(id), insides.length)] ?? "empty";

export function enterWindow(day: Draft): string | null {
  const id = windowOf(day);
  const inside = insideOf(day.seed, id);
  const flat = inside === "shut" ? null : flatBehind(day, inside, id);
  if (flat === null && day.done.includes(id)) return "that window is shut now";
  if (!day.done.includes(id)) day.done = [...day.done, id];
  if (flat !== null) {
    enterFlat(day, flat);
    return null;
  }
  // No room for a flat behind it, or nobody who wants a visitor.
  if (inside === "shut") heated(day, shutHeat);
  day.talk = "window-shut";
  return null;
}

// The act button inside a flat: whoever or whatever is in reach.
export function actInFlat(day: Draft): string | null {
  const { flat } = day;
  const place = flatPlaceAt(day);
  if (flat === null || place === null) return "nothing to do here";
  if (place === "window") return leaveFlat(day);
  if (place === "stairs") return leaveFlat(day, true);
  const met = `${flat.id}-met`;
  if (!day.done.includes(met)) {
    day.done = [...day.done, met];
    if (flat.home === "snack")
      day.vision = Math.min(2 * visionTicks, day.vision + snackVision);
    if (flat.home === "loft") day.rep += loftRep;
    if (flat.home === "empty") day.pocket += floorboardDun;
  }
  day.talk = `window-${flat.home}`;
  return null;
}
