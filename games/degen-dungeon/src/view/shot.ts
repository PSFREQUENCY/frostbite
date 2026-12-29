import { aboardFloor } from "../rules/constants.ts";
import { beams, deckIndexAt } from "../rules/invasion.ts";
import { roofLevel } from "../rules/climb.ts";
import { flying } from "../rules/flight.ts";
import { onLetterTop } from "../rules/mountain.ts";
import { roomAt } from "../rules/rooms.ts";
import { venueAt } from "../rules/venues.ts";
import { flies, type DayState } from "../rules/types.ts";
import type { Intent, Room } from "./camera.ts";
import { deckHeight } from "./saucer-deck.ts";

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
          : state.level === roofLevel && onLetterTop(state.x, state.z)
            ? "vista"
            : "follow";

// What the camera should know of the place: indoors in a shop, low in a crouch or a crawl, how open the ground is, and how fast.
export const roomFor = (state: DayState, open: number): Room => {
  const riding = state.ride !== "foot";
  const deck = beams[deckIndexAt(state)];
  return {
    indoors:
      state.floor === aboardFloor ||
      roomAt(state.x, state.z) !== null ||
      (venueAt(state.x, state.z)?.door ?? null) !== null,
    low: !riding && state.gait >= 2,
    open,
    sealed:
      deck === undefined
        ? null
        : { floor: deckHeight, reach: 11.4, x: deck.x / 100, z: deck.z / 100 },
    speed: riding ? 1 : state.gait === 1 && state.dir >= 0 ? 0.6 : 0,
  };
};
