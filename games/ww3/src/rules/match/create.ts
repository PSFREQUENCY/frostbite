import {
  fullHealth,
  fullStamina,
  ironLimit,
  matchLimit,
} from "../constants.ts";
import { fighterAt } from "../fighters.ts";
import { toward } from "../geometry.ts";
import { kindIndex } from "../kinds.ts";
import {
  method,
  mode,
  stip,
  type Entrant,
  type MatchSetup,
  type MatchState,
  type Wrestler,
} from "./types.ts";

// Where wrestlers start: two teams face off across the ring; three or more spread round it.
const spread: readonly (readonly [number, number])[] = [
  [-1_500, 500],
  [1_500, 500],
  [0, -1_600],
  [-1_500, -1_100],
  [1_500, -1_100],
  [0, 1_600],
];
const sideRows = [600, -900, 1_900];

function startAt(setup: MatchSetup, index: number): readonly [number, number] {
  const teams = new Set(setup.entrants.map(({ team }) => team)).size;
  const entrant = setup.entrants[index];
  if (teams === 2 && entrant !== undefined) {
    const member = setup.entrants
      .slice(0, index)
      .filter(({ team }) => team === entrant.team).length;
    return [entrant.team === 0 ? -1_600 : 1_600, sideRows[member] ?? 0];
  }
  return spread[index] ?? [0, 0];
}

const capped = (value: number): number => Math.max(1, Math.min(12, value));

export function wrestlerFor(entrant: Entrant, x: number, z: number): Wrestler {
  const fighter = fighterAt(entrant.fighter);
  const boost = entrant.boost ?? [0, 0, 0, 0, 0];
  const [pow, spd, tec, tou, cha] = fighter.stats.map((value, at) =>
    capped(value + (boost[at] ?? 0)),
  );
  const maxHealth = fullHealth + (tou ?? 0) * 20;
  return {
    cha: cha ?? 1,
    climbing: 0,
    combo: 0,
    comboTimer: 0,
    count: 0,
    cpu: entrant.cpu,
    dive: kindIndex(fighter.dive),
    diveHits: 0,
    dives: 0,
    downs: 0,
    escape: 0,
    face: toward(-x, -z),
    falls: 0,
    fighter: fighter.index,
    finisher: kindIndex(fighter.finisher),
    finishers: 0,
    finishing: false,
    health: Math.min(maxHealth, entrant.health ?? maxHealth),
    held: 0,
    hits: 0,
    hold: kindIndex(fighter.hold),
    kickouts: 0,
    level: entrant.level,
    maxHealth,
    mode: mode.idle,
    momentum: entrant.momentum ?? 0,
    move: -1,
    other: -1,
    pow: pow ?? 1,
    pressure: 0,
    protect: 0,
    queued: -1,
    queuedUntil: 0,
    reverseFrom: -1,
    reverseUntil: -1,
    run: kindIndex(fighter.run),
    running: false,
    spd: spd ?? 1,
    sprint: false,
    stamina: fullStamina,
    stick: 8,
    strike: kindIndex(fighter.strike),
    style: fighter.style,
    target: -1,
    team: entrant.team,
    tec: tec ?? 1,
    think: 20,
    timer: 0,
    toss: kindIndex(fighter.toss),
    tou: tou ?? 1,
    tx: 0,
    tz: 0,
    weight: fighter.weight,
    willReverse: false,
    x,
    z,
  };
}

// A match at its opening bell. The generator's state comes from the run, so the same run always wrestles the same way.
export function createMatch(setup: MatchSetup, rng: number): MatchState {
  return {
    decidedBy: -1,
    events: [],
    finished: false,
    kind: setup.kind,
    limit: setup.stip === stip.iron ? ironLimit : matchLimit,
    method: method.none,
    over: false,
    rng,
    stip: setup.stip,
    tick: 0,
    voltage: 0,
    winner: -1,
    wrestlers: setup.entrants.map((entrant, index) => {
      const [x, z] = startAt(setup, index);
      return wrestlerFor(entrant, x, z);
    }),
  };
}

// A copy deep enough that a tick can change it without touching the state it came from.
export function copyMatch(match: MatchState): MatchState {
  return {
    ...match,
    events: [],
    wrestlers: match.wrestlers.map((wrestler) => ({ ...wrestler })),
  };
}
