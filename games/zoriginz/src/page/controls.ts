import { attachKeys, standardKeys } from "@frostbite/game-sdk/controls";

import type { Action } from "./director.ts";

// What the hands can do. Enter starts (and, in a chronicle, opens or picks from a ring), P pauses. Arrows or WASD walk (Q, E, Z and C
// the diagonals), and turn a ring; R and F climb up and down. [ and ] (or , and .) choose who or what to deal with, 1 to 9 do a deed to
// them (at a summit, 1 to 4 answer the Archon), Space opens the ring. J, K and L turn the wheel by a season, a year or a decade; G digs
// a stretch of the village tunnel; M sets out for the nearest peak's foot; H opens the tapestry; / goes to the intent line; End seals the
// chronicle; Escape closes. A touch on the screen goes to the director as a tap.
export const keys = {
  ...standardKeys,
  ArrowDown: "south",
  ArrowLeft: "west",
  ArrowRight: "east",
  ArrowUp: "north",
  BracketLeft: "previous",
  BracketRight: "next",
  Comma: "previous",
  Digit1: "deed1",
  Digit2: "deed2",
  Digit3: "deed3",
  Digit4: "deed4",
  Digit5: "deed5",
  Digit6: "deed6",
  Digit7: "deed7",
  Digit8: "deed8",
  Digit9: "deed9",
  End: "seal",
  Escape: "close",
  KeyA: "west",
  KeyC: "southEast",
  KeyD: "east",
  KeyE: "northEast",
  KeyF: "down",
  KeyG: "dig",
  KeyH: "history",
  KeyJ: "season",
  KeyK: "year",
  KeyL: "decade",
  KeyM: "mountain",
  KeyQ: "northWest",
  KeyR: "up",
  KeyS: "south",
  KeyW: "north",
  KeyZ: "southWest",
  Period: "next",
  Slash: "speak",
  Space: "ring",
} as const satisfies Record<string, Action>;

export interface Hands {
  readonly key: (action: Action) => void;
  readonly tap: (clientX: number, clientY: number) => void;
}

// Keys on the page and taps on the screen. Returns a function that stops listening.
export function attachControls(screen: HTMLElement, hands: Hands): () => void {
  const stopKeys = attachKeys(window, keys, (action, phase) => {
    if (phase === "down") hands.key(action);
  });
  const onPointer = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    hands.tap(event.clientX, event.clientY);
    event.preventDefault();
  };
  screen.addEventListener("pointerdown", onPointer);
  return () => {
    stopKeys();
    screen.removeEventListener("pointerdown", onPointer);
  };
}
