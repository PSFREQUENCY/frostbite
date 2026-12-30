import type { Power, Weird } from "../rules/powers.ts";

// Each hero's power by name, on its button with its level (`rules/powers.ts`). A draft for the owner.
export const powerNames: Readonly<Record<Power, string>> = {
  appreciate: "Appreciate",
  blink: "Blink",
  breath: "Frost breath",
  charge: "Super charge",
  dig: "Dig",
  fly: "Fly",
  sense: "Charge, sense S",
  shimmer: "Shimmer",
  sight: "Cat sight",
  strength: "Bear strength",
  vision: "Sniff out",
  weird: "Stay weird",
};
// What came of Chaos's power, in his own words (the rules' `weirdOf`).
export const weirdLines: Readonly<Record<Weird, string>> = {
  feet: "Stay weird! My feet want to go fast, and I am going with them!",
  laugh: "Stay weird! The whole street is laughing, so nobody is mad at me.",
  rain: "Stay weird! It is raining DUN, and some of it is in my pocket!",
};
// Pip's line while the dragon flies (`rules/flight.ts`).
export const flyingLine = (left: number): string =>
  `Flying! ${String(left)} seconds left in the air: use your power again to land.`;
