import { pauseCopy, type Pause } from "@frostbite/game-sdk/pause";

import { byHand, whenInHand } from "../in-hand.ts";
import { plainOf } from "./keycaps.ts";

const pausedNote = (): string =>
  plainOf(
    byHand(
      pauseCopy.paused,
      pauseCopy.paused,
      "Paused. Carry on with [Space] or [P], or go to another button with [1] and [2].",
    ),
  );

// Keeps the pause button's words and the note under the screen in step with the pause: "Resume" and the pause note while paused, and the
// note the page would show anyway (`resting`) after. Both name the keys, the thumbs or the controller in hand, and change with it.
export function followPause(
  pause: Pause,
  button: HTMLElement,
  note: HTMLElement,
  resting: () => string,
): void {
  const write = (): void => {
    note.textContent = pause.paused() ? pausedNote() : resting();
  };
  pause.subscribe((paused) => {
    button.textContent = paused ? pauseCopy.resume : pauseCopy.pause;
    write();
  });
  whenInHand(write);
}
