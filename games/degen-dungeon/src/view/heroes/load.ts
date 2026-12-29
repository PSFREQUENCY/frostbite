import type { CreatureName } from "./shape.ts";

// Which hero is which sculpted figure, by number (10 is Bit). Volt, Nib, Lumen and Hrimm are Floe Run's own; the rest are made for this game
// the same way (`art/heroes/`).
export const modelOf: readonly CreatureName[] = [
  "volt",
  "nib",
  "lumen",
  "hrimm",
  "omen",
  "chip",
  "mint",
  "rally",
  "dip",
  "slip",
  "bit",
];
