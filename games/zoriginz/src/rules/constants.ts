// Everything the rules measure, in whole numbers. Time is counted in weeks (a season is 13, a year 52); a place is a chunk of the endless
// world, named by two whole coordinates (y grows to the south). Nothing here is a float, so every engine plays a chronicle out the same way.
export const gameId = "zoriginz";
export const verifierId = "zoriginz";
export const verifierVersion = 1;

export const weeksPerSeason = 13;
export const weeksPerYear = 52;
// A chronicle closes itself when its last page is full: 240 years, or 4,000 choices (under the 5,000 a run record may hold).
export const maxYears = 240;
export const maxWeeks = maxYears * weeksPerYear;
export const maxMoves = 4_000;

// How far the wheel turns in one go.
export const spanWeeks = { decade: 520, season: 13, year: 52 } as const;
export type Span = keyof typeof spanWeeks;
export const spans: readonly Span[] = ["season", "year", "decade"];

// The eight ways to walk, clockwise from north.
export const directions: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
];
// The world is endless in practice; this bound only keeps every coordinate a safe whole number.
export const worldLimit = 100_000;

// The known world: settlements the rules keep simulating, and the ones that have faded into legend (a short record each).
export const maxKnown = 24;
export const maxLegends = 48;
// The ledger keeps its last entries word for word; its counts are kept for ever.
export const maxLedger = 400;
// The people a settlement keeps by name, living or lately dead.
export const maxPeople = 12;
export const maxExplored = 600;
export const skillCap = 100;
export const comeOfAge = 16;
export const leaderGrudge = 50;
export const mercWage = 10;
export const maxMercs = 12;

// The three Archon Peaks: how many bands of altitude each has (the last is the summit), and the climb's time cost.
export const bandsPerPeak = 6;
export const weeksPerBand = 2;
export const peakNames = [
  "Obsidian Echoes",
  "Solar Ash",
  "Verdant Whisper",
] as const;

// What a wanderer starts with.
export const startPurse = {
  coin: 40,
  lanterns: 0,
  pitons: 0,
  provisions: 8,
  rope: 0,
  warmth: 2,
} as const;
