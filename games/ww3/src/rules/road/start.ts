import { startState } from "@frostbite/game-sdk/seeded";

import { noStick } from "../constants.ts";
import { pay, reason, startDun } from "./shop.ts";
import { booking, phase, type RoadState } from "./types.ts";

// A new Road, on the select screen, with the signing money in hand.
export function startRoad(seed: number): RoadState {
  const road: RoadState = {
    belts: 0,
    bet: -1,
    booking: booking.none,
    boost: [0, 0, 0, 0, 0],
    calm: 0,
    catwalk: 0,
    clout: 0,
    contender: 0,
    day: 1,
    drill: null,
    dun: 0,
    ended: false,
    errands: 0,
    fated: false,
    fighter: -1,
    flags: 0,
    flow: 0,
    gear: 0,
    gyms: 0,
    home: 0,
    last: null,
    ledger: [],
    match: null,
    momentum: 0,
    moves: [],
    partner: -1,
    passed: false,
    phase: phase.select,
    practice: 0,
    picks: -1,
    resume: phase.story,
    sparred: 0,
    sparring: false,
    summit: 0,
    tickets: 0,
    climbed: 0,
    rng: startState(seed),
    score: 0,
    stars: 0,
    stick: noStick,
    streak: 0,
    street: false,
    tick: 0,
    undercard: [],
    week: 0,
    xp: 0,
  };
  pay(road, reason.start, startDun);
  return road;
}
