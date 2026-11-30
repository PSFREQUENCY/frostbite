// A chronicle as the rules hold it. Every number is a whole number. The rules copy the state before they change it, so a step never
// changes the state it was given.
export const verbs = [
  "observe",
  "trade",
  "offer",
  "teach",
  "protect",
  "bribe",
  "threaten",
  "steal",
  "sabotage",
] as const;
export type Verb = (typeof verbs)[number];

export const goods = [
  "provisions",
  "warmth",
  "rope",
  "pitons",
  "lantern",
] as const;
export type Good = (typeof goods)[number];

// The six works of a settlement, in this order everywhere (a target of -1 to -6 names one of them).
export const works = [
  "mill",
  "granary",
  "forge",
  "market",
  "shrine",
  "watch",
] as const;
export type Work = (typeof works)[number];

export type Role =
  | "apprentice"
  | "baker"
  | "bandit"
  | "builder"
  | "child"
  | "elder"
  | "farmer"
  | "guard"
  | "keeper"
  | "merchant"
  | "miller"
  | "smith";

export type Need = "coin" | "food" | "knowledge" | "none" | "safety";

// Bits of a person's nature.
export const trait = {
  brave: 32,
  curious: 128,
  devout: 4,
  fearful: 64,
  greedy: 16,
  kind: 8,
  pragmatic: 1,
  vengeful: 2,
} as const;
export type Trait = keyof typeof trait;

export interface Person {
  alive: boolean;
  born: number;
  // Coin a bandit leader has taken from the settlement to pay blades with.
  chest: number;
  // The craft a person was raised to, which a leader goes back to when made peace with.
  craft: Role;
  dies: number;
  exiled: boolean;
  fear: number;
  // How much the person holds against the wanderer's line, 0 to 100.
  grudge: number;
  // How much the person has heard of the wanderer's line without meeting them.
  heard: number;
  heirloom: number;
  readonly id: number;
  leader: boolean;
  met: boolean;
  name: string;
  need: Need;
  needAmount: number;
  parent: number;
  role: Role;
  taught: number;
  // The ledger entry that taught them, or -1.
  taughtBy: number;
  traits: number;
  trust: number;
  // The ledger entry of the wrong they remember (their own or a parent's), or -1.
  wrongedBy: number;
  // The week of their last standoff with the wanderer.
  lastStandoff: number;
}

export interface Settlement {
  // The latest deed of the wanderer that troubles this place (a ledger id), how much, and how much good they have done here.
  blame: number;
  blameBy: number;
  banditry: number;
  // The levels the works were raised to, which rebuilding restores.
  built: number[];
  coin: number;
  credit: number;
  creditBy: number;
  famines: number;
  food: number;
  founded: number;
  golden: boolean;
  lastVisit: number;
  name: string;
  order: number;
  people: Person[];
  population: number;
  prosperity: number;
  // For each work, the week its ruins can first be cleared after it was brought down on purpose, and the ledger entry of that deed (-1 if
  // none), so its rebuilding answers that deed.
  ruins: number[];
  scars: number[];
  size: number;
  unrest: number;
  works: number[];
  // The tunnel under the place: how many stretches are dug (each opens one more of its ways, from the hole under the well to the long
  // way out to the fields), which generation of the wanderer's line last dug it (-1 never), and the week of that digging.
  tunnel: number;
  tunnelBy: number;
  tunnelWeek: number;
  readonly x: number;
  readonly y: number;
}

export interface Legend {
  readonly name: string;
  readonly prosperity: number;
  readonly x: number;
  readonly y: number;
}

export interface Heirloom {
  // The person who gave it; a leader of that blood takes it back as peace.
  readonly from: number;
  readonly id: number;
}

export interface Wanderer {
  born: number;
  coin: number;
  composure: number;
  dies: number;
  endurance: number;
  generation: number;
  heirlooms: Heirloom[];
  lanterns: number;
  name: string;
  navigation: number;
  pitons: number;
  provisions: number;
  rope: number;
  warmth: number;
}

export interface Relic {
  readonly band: number;
  readonly entry: number;
  readonly item: Good;
  readonly owner: string;
  readonly peak: number;
}

export interface Communion {
  readonly answers: number[];
  readonly archon: number;
  // The ledger entries the Archon asks about, one a round (-1 where there was none).
  readonly asked: number[];
}

export type EntryKind =
  | "age"
  | "arrive"
  | "bandit-rise"
  | "base-camp"
  | "birth"
  | "bribe"
  | "caught"
  | "climb-fail"
  | "death"
  | "defection"
  | "drove-out"
  | "dug"
  | "famine"
  | "fire"
  | "fled"
  | "golden"
  | "inherit-grudge"
  | "lost"
  | "mended"
  | "need-met"
  | "offer"
  | "paid-off"
  | "protect"
  | "pupil-rise"
  | "raid"
  | "raised"
  | "rebuilt"
  | "relic"
  | "robbed"
  | "sabotage"
  | "sheltered"
  | "silence"
  | "steal"
  | "stranger"
  | "succession"
  | "summit"
  | "teach"
  | "threaten"
  | "trade";

export interface Entry {
  // The entry that caused this one (a deed of the wanderer's line, as far back as it reaches), or -1.
  readonly cause: number;
  readonly id: number;
  readonly kind: EntryKind;
  readonly size: number;
  readonly place: string;
  readonly week: number;
  readonly what: string;
  readonly who: string;
}

// Most counters only grow. `ages`, `bases` and `summits` are bits: the ages invoked (archon * 2 + the slot - 1), and the peaks reached.
export interface Counters {
  ages: number;
  ambition: number;
  bandits: number;
  bases: number;
  bribes: number;
  cruelty: number;
  deeds: number;
  dug: number;
  echoes: number;
  golden: number;
  highestBand: number;
  inherited: number;
  kindness: number;
  mended: number;
  needsMet: number;
  protects: number;
  pupils: number;
  relics: number;
  reopened: number;
  sabotages: number;
  sheltered: number;
  strangers: number;
  summits: number;
  taught: number;
  trades: number;
  // The most stretches any tunnel of the line has reached.
  tunnelled: number;
  visited: number;
  walked: number;
}

export type EndCause = "moves" | "sealed" | "time";

export interface World {
  climb: { band: number; peak: number };
  communion: Communion | null;
  counters: Counters;
  cause: EndCause | null;
  directives: number[];
  // The echoes counted so far, as keys of the deed and the kind of answer (see the ledger).
  echoed: number[];
  ended: boolean;
  explored: number[];
  fame: number;
  heading: number;
  house: string;
  infamy: number;
  known: Settlement[];
  // The latest deed of the wanderer's line in the ledger, or -1.
  lastDeed: number;
  ledger: Entry[];
  legends: Legend[];
  moves: number;
  nextEntry: number;
  nextPerson: number;
  relics: Relic[];
  rng: number;
  readonly seed: number;
  // The bandit leader the wanderer stands before, or -1.
  standoff: number;
  wanderer: Wanderer;
  week: number;
  x: number;
  y: number;
}
