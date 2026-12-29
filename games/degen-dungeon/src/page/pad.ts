// A controller in hand plays the game as the keys do, and reaches every button: the left stick or the cross walks (arrows), A acts or
// starts (Enter), B is no (Escape), X jumps (Space), Y opens the backpack, the shoulders run and use the power, the triggers climb down and up, the sticks pressed crawl and duck, Select is frost vision, and Start pauses. While a
// badge's card or the badge book is up, the cross and stick carry a highlight from button to button and A presses the one lit. Buttons are
// named as a standard controller prints them; nothing here is part of the rules.
interface PadLike {
  readonly axes: readonly number[];
  readonly buttons: readonly { readonly pressed: boolean }[];
}
export interface Pad {
  // One look at the controllers, each frame.
  poll(): void;
}

// The standard mapping's buttons by number, and the key each stands for.
const buttonKeys: Readonly<Record<number, readonly [string, string]>> = {
  0: ["Enter", "Enter"],
  1: ["Escape", "Escape"],
  2: [" ", "Space"],
  3: ["b", "KeyB"],
  4: ["Shift", "ShiftLeft"],
  5: ["q", "KeyQ"],
  6: ["f", "KeyF"],
  7: ["r", "KeyR"],
  8: ["v", "KeyV"],
  9: ["p", "KeyP"],
  10: ["z", "KeyZ"],
  11: ["c", "KeyC"],
  12: ["ArrowUp", "ArrowUp"],
  13: ["ArrowDown", "ArrowDown"],
  14: ["ArrowLeft", "ArrowLeft"],
  15: ["ArrowRight", "ArrowRight"],
};
const lean = 0.5;
const [up, down_, left, right] = (
  ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] as const
).map((name) => [name, name] as const);

export function createPad(
  page: Document,
  pads: () => readonly (PadLike | null)[],
  dialog: () => HTMLElement | null,
): Pad {
  const view = page.defaultView;
  const down = new Set<string>();
  // The keys sent down to the game and not yet let up.
  const sent = new Set<string>();
  const send = (
    type: "keydown" | "keyup",
    [key, code]: readonly [string, string],
  ): void => {
    view?.dispatchEvent(new KeyboardEvent(type, { bubbles: true, code, key }));
  };
  // A press held over a card or the book moves the highlight once.
  const step = (by: number): void => {
    const open = dialog();
    if (open === null) return;
    const buttons = [
      ...open.querySelectorAll<HTMLButtonElement>("button:not([disabled])"),
    ];
    if (buttons.length === 0) return;
    const at = buttons.findIndex((button) => button === page.activeElement);
    buttons[(at + by + buttons.length) % buttons.length]?.focus({
      preventScroll: true,
    });
  };
  const press = (
    name: string,
    held: boolean,
    keys: readonly [string, string],
  ): void => {
    if (held === down.has(name)) return;
    if (held) down.add(name);
    else down.delete(name);
    if (!held) {
      // Let up only what the game was sent down, so a key held as a card came up still stops.
      if (sent.delete(name)) send("keyup", keys);
      return;
    }
    const open = dialog();
    const lit = page.activeElement;
    if (open === null) {
      sent.add(name);
      send("keydown", keys);
    } else if (
      keys[1] === "Enter" &&
      lit instanceof HTMLButtonElement &&
      open.contains(lit)
    )
      lit.click();
    else if (keys[1] === "ArrowRight" || keys[1] === "ArrowDown") step(1);
    else if (keys[1] === "ArrowLeft" || keys[1] === "ArrowUp") step(-1);
    else if (keys[1] === "Escape") send("keydown", keys);
  };
  return {
    poll() {
      const pad = pads().find((each) => each !== null) ?? null;
      if (pad === null) return;
      for (const [number, keys] of Object.entries(buttonKeys))
        press(
          `button${number}`,
          pad.buttons[Number(number)]?.pressed ?? false,
          keys,
        );
      const [x = 0, y = 0] = pad.axes;
      for (const [name, held, keys] of [
        ["stickLeft", x < -lean, left],
        ["stickRight", x > lean, right],
        ["stickUp", y < -lean, up],
        ["stickDown", y > lean, down_],
      ] as const)
        if (keys !== undefined) press(name, held, keys);
    },
  };
}
