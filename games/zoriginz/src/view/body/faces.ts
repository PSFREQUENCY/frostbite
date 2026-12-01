import type { Painted } from "./skull.ts";

// The faces a person can wear, painted as Peaceful Savage paints its family's: each mood is one of the painted mouths (a calm closed
// smile, a big smile, a smirk, an open mouth, a worried one turned down), how far the brows lift (below 0 their inner ends rise in worry)
// and how far their inner ends are drawn down in a frown.
export type Expression =
  "afraid" | "awe" | "calm" | "focus" | "hostile" | "warm" | "wary";

export interface Feeling {
  readonly frown: number;
  readonly lift: number;
  readonly painted: Painted;
}

export const faces: Readonly<Record<Expression, Feeling>> = {
  afraid: { frown: 0, lift: -1, painted: "worry" },
  awe: { frown: 0, lift: 1, painted: "open" },
  calm: { frown: 0, lift: 0, painted: "calm" },
  focus: { frown: 0.5, lift: 0, painted: "calm" },
  hostile: { frown: 1, lift: 0, painted: "worry" },
  warm: { frown: 0, lift: 0.4, painted: "smile" },
  wary: { frown: 0.4, lift: 0, painted: "smirk" },
};
