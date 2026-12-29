import { aboardFloor } from "../rules/constants.ts";
import { beams, deckIndexAt } from "../rules/invasion.ts";
import { roofLevel } from "../rules/climb.ts";
import { flying } from "../rules/flight.ts";
import { onLetterTop } from "../rules/mountain.ts";
import { roomAt } from "../rules/rooms.ts";
import { venueAt } from "../rules/venues.ts";
import { flies, type DayState } from "../rules/types.ts";
import type { Intent, Room } from "./camera.ts";
import { flatDeep, flatPlaceAt, inFlat } from "../rules/flats.ts";
import { heightOf } from "./actor.ts";
import { flatHeight } from "./flat-height.ts";
import { hillAt } from "./hill.ts";
import { deckHeight } from "./saucer-deck.ts";

// Standing still at a flat's open window, the hero looks out over the town.
export const atWindow = (state: DayState): boolean =>
  state.flat !== null && state.dir < 0 && flatPlaceAt(state) === "window";
// Which way the hero is turned (radians from east toward south): the way they last went, straight in as they climb into a flat, and out
// over the town at its window.
export function createFacing(): (state: DayState) => number {
  let heading = Math.PI / 2;
  let inside = false;
  return (state) => {
    const { flat } = state;
    if (state.dir >= 0) heading = (state.dir * Math.PI) / 8;
    else if (flat !== null && !inside)
      heading = Math.atan2(flat.south, flat.east);
    inside = flat !== null;
    return flat !== null && atWindow(state)
      ? Math.atan2(-flat.south, -flat.east)
      : heading;
  };
}

// Which shot a moment calls for: a talk's two-shot, hands when a spot is used, the sky from a helicopter or a saucer (and from the Green Line
// or a saucer's beam, carrying the hero up), a wide one on a ride or the road north, the lookout over the city for a hero sitting on a WAGMI letter, and the shoulder camera otherwise.
export const intentFor = (state: DayState, closeUp: boolean): Intent =>
  state.talk !== null
    ? "talk"
    : closeUp
      ? "hands"
      : flies(state.ride) ||
          state.line !== null ||
          state.beamed > 0 ||
          flying(state)
        ? "sky"
        : state.ride !== "foot" || state.gate > 0
          ? "ride"
          : atWindow(state)
            ? "window"
            : state.level === roofLevel && onLetterTop(state.x, state.z)
              ? "vista"
              : "follow";

// What the camera should know of the place: indoors in a shop, low in a crouch or a crawl, how open the ground is, and how fast.
export const roomFor = (state: DayState, open: number): Room => {
  const riding = state.ride !== "foot";
  const deck = beams[deckIndexAt(state)];
  const { flat } = state;
  const middle = flat === null ? null : inFlat(flat, 0, flatDeep / 2);
  return {
    indoors:
      state.floor === aboardFloor ||
      flat !== null ||
      roomAt(state.x, state.z) !== null ||
      (venueAt(state.x, state.z)?.door ?? null) !== null,
    low: !riding && state.gait >= 2,
    open,
    sealed:
      flat !== null && middle !== null
        ? {
            floor:
              hillAt(flat.out.x / 100, flat.out.z / 100) + flatHeight(flat),
            reach: flatDeep / 200 - 0.15,
            x: middle.x / 100,
            z: middle.z / 100,
          }
        : deck === undefined
          ? null
          : {
              floor: deckHeight,
              reach: 11.4,
              x: deck.x / 100,
              z: deck.z / 100,
            },
    tall: heightOf(state.hero),
    speed: riding ? 1 : state.gait === 1 && state.dir >= 0 ? 0.6 : 0,
  };
};
