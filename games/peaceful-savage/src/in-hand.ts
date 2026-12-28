import { byInput } from "@frostbite/game-sdk/touch";

// What the player has in hand, for the words. A keyboard and a finger each have lines of their own; a controller has the keyboard's, with
// the names of its own buttons where the keys were: "Press [E]" is "Press [X]", or "Press [□]". A controller tells of itself with its first
// press, and is put down as soon as a key or a finger is used again.
const keyNames = [
  "+",
  "-",
  "1",
  "2",
  "7",
  "E",
  "Enter",
  "H",
  "I",
  "P",
  "Q",
  "Shift",
  "Space",
] as const;
export type KeyName = (typeof keyNames)[number];
export type Names = Readonly<Record<KeyName, string>>;
const isKey = (word: string): word is KeyName =>
  keyNames.some((name) => name === word);

let held: Names | null = null;
const told = new Set<() => void>();

export const inHand = (): Names | null => held;
export function takeInHand(names: Names | null): void {
  if (names === held) return;
  held = names;
  for (const tell of told) tell();
}
// Tells `tell` each time the player changes hands; returns the way to stop it.
export function whenInHand(tell: () => void): () => void {
  told.add(tell);
  return () => told.delete(tell);
}

// What the act key is called: by itself, in the prompt over a thing.
export const actName = (): string => held?.E ?? byInput("E", "Tap");

// A keyboard's line with the buttons of the controller in hand. (One button practises whatever is most worth it, where a keyboard has one for
// each hand-key.)
export const renamed = (line: string, names: Names): string =>
  line
    .replace("[1] to [6]", "[7]")
    .replace("Press the [arrow keys]", "Push the [arrow keys]")
    .replace(/\[([^\]]+)\]/gu, (whole, key: string) =>
      key === "arrow keys" ? "[stick]" : isKey(key) ? `[${names[key]}]` : whole,
    );

// What to say for what is in hand: a line for a keyboard, one for a finger, and one for a controller where the keyboard's would not do.
export const byHand = (
  keys: string,
  touch: string,
  forHeld: string = keys,
): string => (held === null ? byInput(keys, touch) : renamed(forHeld, held));
