// The faces a person can wear: how the brows tilt and lift, how shut the lids rest, how the mouth turns and how open the jaw is.
export type Expression =
  "afraid" | "awe" | "calm" | "focus" | "hostile" | "warm" | "wary";

export interface Face {
  // Brow tilt (degrees, inner end down when positive), brow lift (metres), how shut the lids rest (0 open, 1 shut, below 0 wide),
  // how far the mouth's corners rise (metres; below 0 they fall), and how open the jaw rests (degrees).
  readonly jaw: number;
  readonly lids: number;
  readonly lift: number;
  readonly smile: number;
  readonly tilt: number;
}

export const faces: Readonly<Record<Expression, Face>> = {
  afraid: { jaw: 8, lids: -0.15, lift: 0.004, smile: -0.003, tilt: -14 },
  awe: { jaw: 10, lids: -0.12, lift: 0.005, smile: 0.001, tilt: -6 },
  calm: { jaw: 0, lids: 0.12, lift: 0, smile: 0.0018, tilt: 0 },
  focus: { jaw: 0, lids: 0.22, lift: -0.001, smile: 0, tilt: 6 },
  hostile: { jaw: 3, lids: 0.32, lift: -0.002, smile: -0.004, tilt: 16 },
  warm: { jaw: 2, lids: 0.08, lift: 0.002, smile: 0.0055, tilt: -3 },
  wary: { jaw: 0, lids: 0.28, lift: -0.001, smile: -0.0012, tilt: 8 },
};
