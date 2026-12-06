import type { Style } from "../fighter-types.ts";

// What a wrestler is doing. The rules move each mode on by its timer; the view poses each one.
export const mode = {
  climb: 13,
  celebrate: 18,
  dive: 14,
  down: 6,
  held: 12,
  holding: 11,
  idle: 0,
  out: 17,
  pinned: 10,
  pinning: 9,
  rising: 7,
  stagger: 8,
  strike: 1,
  taunt: 15,
  tieHeld: 3,
  tieLead: 2,
  toss: 4,
  tossed: 5,
  whipped: 16,
} as const;
export type Mode = (typeof mode)[keyof typeof mode];

// What a climb is of.
export const climbOf = { corner: 0, door: 2, ladder: 1 } as const;

// Match types and stipulations.
export const matchKind = {
  handicap: 4,
  scramble: 3,
  singles: 0,
  tag: 2,
  triple: 1,
} as const;
export type MatchKind = (typeof matchKind)[keyof typeof matchKind];

export const stip = { cage: 3, gwei: 4, iron: 1, ladder: 2, none: 0 } as const;
export type Stip = (typeof stip)[keyof typeof stip];

// How a match was won.
export const method = {
  decision: 5,
  escape: 4,
  eliminated: 6,
  ladder: 3,
  none: 0,
  pin: 1,
  submission: 2,
} as const;
export type Method = (typeof method)[keyof typeof method];

// Something that happened on a tick, for the view and the sound: `code * 16 + wrestler`.
export const event = {
  bell: 17,
  climb: 13,
  count1: 5,
  count2: 6,
  count3: 7,
  diveHit: 3,
  diveMiss: 4,
  elimination: 14,
  escape: 19,
  finisher: 11,
  hit: 1,
  kickout: 8,
  ladderTop: 18,
  noCount: 23,
  ropeBreak: 10,
  reversal: 16,
  slam: 2,
  tap: 9,
  taunt: 12,
  tieUp: 21,
  whiff: 20,
  whip: 22,
  zap: 15,
} as const;

export interface Wrestler {
  fighter: number;
  team: number;
  cpu: boolean;
  // How sharp the computer plays (1 to 5); 0 for the player.
  level: number;
  pow: number;
  spd: number;
  tec: number;
  tou: number;
  cha: number;
  weight: number;
  style: Style;
  // The kinds (as numbered by `kindNames`) this wrestler's attacks use.
  finisher: number;
  toss: number;
  strike: number;
  hold: number;
  dive: number;
  run: number;
  x: number;
  z: number;
  face: number;
  mode: Mode;
  timer: number;
  // The kind of move under way, -1 for none, -2 for a whip.
  move: number;
  // Who the move is with, -1 for nobody.
  other: number;
  finishing: boolean;
  health: number;
  maxHealth: number;
  stamina: number;
  momentum: number;
  stick: number;
  held: number;
  running: boolean;
  sprint: boolean;
  combo: number;
  comboTimer: number;
  // A button pressed while busy, kept for a few ticks, -1 for none.
  queued: number;
  queuedUntil: number;
  escape: number;
  count: number;
  pressure: number;
  // The ticks a reversal press counts on (the computer decides when the attack starts instead).
  reverseFrom: number;
  reverseUntil: number;
  willReverse: boolean;
  think: number;
  target: number;
  // Where a dive or a whip is headed, and what a climb is of.
  tx: number;
  tz: number;
  climbing: number;
  // Extra to beat to kick out, after a finisher.
  protect: number;
  falls: number;
  downs: number;
  kickouts: number;
  dives: number;
  diveHits: number;
  finishers: number;
  hits: number;
}

export interface MatchState {
  kind: MatchKind;
  stip: Stip;
  tick: number;
  limit: number;
  rng: number;
  wrestlers: Wrestler[];
  over: boolean;
  // The winning team, -1 while it goes or when nobody won.
  winner: number;
  method: Method;
  // Who won it for their team (pinned, made tap, climbed or escaped), -1 for none, and whether a finisher set up that fall.
  decidedBy: number;
  finished: boolean;
  events: number[];
  voltage: number;
}

export interface Entrant {
  readonly fighter: number;
  readonly team: number;
  readonly cpu: boolean;
  readonly level: number;
  // Added to the fighter's stats (training on the Road), and a head start in momentum.
  readonly boost?: readonly [number, number, number, number, number];
  readonly momentum?: number;
  readonly health?: number;
}

export interface MatchSetup {
  readonly kind: MatchKind;
  readonly stip: Stip;
  readonly entrants: readonly Entrant[];
}
