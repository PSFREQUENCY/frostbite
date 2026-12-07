import { fighterCount, playable } from "./fighters.ts";

// The Fate Gate: twenty-one glowing symbols on the arena's great gate. A symbol picked there, with the run's own luck, matches the
// player to a wrestler (and so to the hometown their Road starts from).

export const fateSymbols = 21;
// A Road's first choice is a wrestler's index, or this plus a symbol.
export const fateBase = 256;

const pool: readonly number[] = Array.from(
  { length: fighterCount },
  (_, index) => index,
).filter(playable);

export const fated = (luck: number, symbol: number): number =>
  pool[(luck + symbol * 7_919) % pool.length] ?? 0;
