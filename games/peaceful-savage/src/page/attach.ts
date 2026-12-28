import { inHand, takeInHand, whenInHand } from "../in-hand.ts";
import { createController, type Joined, ours } from "./controller.ts";
import { attachKeyboard, type Hands } from "./controls.ts";
import type { PadLike } from "./pads.ts";
import { createPicker } from "./picker.ts";
import { attachTouch } from "./thumb.ts";

// Every way there is to play, joined to the page at once: a keyboard, a finger, and a controller or a joystick.

// The page is told what is in hand (`data-hand`), so the thumb's ring and buttons leave the picture while a controller is, and the two answers
// of a choice carry the names of its buttons. A key or a finger, and the controller is put down. Called before anything else listens for
// keys: a card held up keeps them to itself.
export function heedHands(main: HTMLElement): void {
  const other = (): void => {
    if (!ours()) takeInHand(null);
  };
  window.addEventListener("keydown", other, true);
  window.addEventListener("pointerdown", other, true);
  whenInHand(() => {
    const names = inHand();
    main.dataset.hand = names === null ? "" : "controller";
    for (const [id, name] of [
      ["choice-0", names?.[1]],
      ["choice-1", names?.[2]],
    ] as const) {
      const answer = document.getElementById(id);
      if (answer !== null) answer.dataset.key = name ?? "";
    }
  });
}

// The pads the browser lists: none where it has no such thing, or where the page round the game keeps them to itself.
export function padsNow(): readonly (PadLike | null)[] {
  try {
    return navigator.getGamepads();
  } catch {
    return [];
  }
}

export interface Ways extends Pick<Joined, "after" | "look" | "playing"> {
  readonly grabs: (event: PointerEvent) => boolean;
  readonly keys: Hands;
  readonly now: () => number;
  readonly touch: Hands;
}

// Returns what to call each frame.
export function attachHands(
  main: HTMLElement,
  { after, grabs, keys, look, now, playing, touch }: Ways,
): (time: number) => void {
  attachKeyboard(keys);
  attachTouch(main, touch, now, grabs);
  const read = createController({
    after,
    hands: keys,
    look,
    picker: createPicker(),
    playing,
  });
  return (time) => {
    read(padsNow(), time);
  };
}
