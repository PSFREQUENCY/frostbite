import { fieldsOf, refuse, withFields } from "@frostbite/game-sdk/run-inputs";
import type {
  GameVerifier,
  RunInput,
  Stepped,
} from "@frostbite/game-sdk/run-record";

import { act, isGood } from "./acts.ts";
import { commune } from "./communion.ts";
import {
  maxMoves,
  spans,
  spanWeeks,
  verifierId,
  verifierVersion,
  type Span,
} from "./constants.ts";
import { climb } from "./expedition.ts";
import { earnedBy } from "./milestones.ts";
import { legacyOf } from "./score.ts";
import { here } from "./settlements.ts";
import { cloneWorld, startWorld } from "./start.ts";
import { travel } from "./travel.ts";
import { dig } from "./tunnel.ts";
import { verbs, type Verb, type World } from "./types.ts";
import { improve } from "./wanderer.ts";
import { advance } from "./world.ts";

// The rules of ZoriginZ as a pure state machine: the same seed and choices always play out the same chronicle, which is what lets the
// platform replay one it issued a seed for. There is no clock: a choice is a move, and the weeks it takes pass inside the rules.
//
// Inputs (each takes exactly these fields):
//   `act` { verb, target, good }: a deed in a settlement (target: a person's id, -1 to -6 a work, -7 the place; good: "" unless trading).
//   `wait` { span }: turns the wheel a "season", "year" or "decade" (a standoff that starts stops it).
//   `travel` { dir }: walks one chunk, 0 north, clockwise to 7 north-west.
//   `climb` { dir }: up (1) or down (-1) a band of the Archon Peak the wanderer stands at.
//   `commune` { answer }: answers the Archon, 0 hold, 1 burn, 2 release, 3 offer an heirloom.
//   `dig` {}: digs a stretch of the village tunnel where the wanderer is (a season and ten coin).
//   `end` {}: seals the chronicle.
const isVerb = (value: unknown): value is Verb =>
  typeof value === "string" && (verbs as readonly string[]).includes(value);
const isSpan = (value: unknown): value is Span =>
  typeof value === "string" && (spans as readonly string[]).includes(value);
const whole = (value: unknown, low: number, high: number): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= low &&
  value <= high;

function wait(world: World, span: Span): string | null {
  if (world.communion !== null) return "the Archon is speaking: answer it";
  if (world.climb.band > 0) return "the mountain is no place to wait";
  if (world.standoff >= 0) return "a standoff must be answered first";
  const weeks = spanWeeks[span];
  if (here(world) === undefined) {
    const need = Math.trunc(weeks / 13);
    const eaten = Math.min(world.wanderer.provisions, need);
    world.wanderer.provisions -= eaten;
    improve(world, "endurance", eaten - need);
  }
  advance(world, weeks, true);
  return null;
}

function apply(world: World, input: RunInput): string | null {
  switch (input.type) {
    case "act": {
      const fields = fieldsOf(input.data, ["good", "target", "verb"]);
      if (typeof fields === "string") return fields;
      const { good, target, verb } = fields;
      if (!isVerb(verb)) return "no such deed";
      if (!whole(target, -7, 0x7fff_ffff))
        return "the target must be a whole number from -7 up";
      const named =
        good === ""
          ? ""
          : typeof good === "string" && isGood(good)
            ? good
            : null;
      if (named === null) return "no such good";
      return act(world, { good: named, target, verb });
    }
    case "wait": {
      const fields = fieldsOf(input.data, ["span"]);
      if (typeof fields === "string") return fields;
      return isSpan(fields.span)
        ? wait(world, fields.span)
        : "the span is season, year or decade";
    }
    case "travel": {
      const fields = fieldsOf(input.data, ["dir"]);
      if (typeof fields === "string") return fields;
      return whole(fields.dir, 0, 7)
        ? travel(world, fields.dir)
        : "the direction is a whole number from 0 to 7";
    }
    case "climb": {
      const fields = fieldsOf(input.data, ["dir"]);
      if (typeof fields === "string") return fields;
      return fields.dir === 1 || fields.dir === -1
        ? climb(world, fields.dir)
        : "climb up with 1 or down with -1";
    }
    case "commune": {
      const fields = fieldsOf(input.data, ["answer"]);
      if (typeof fields === "string") return fields;
      return whole(fields.answer, 0, 3)
        ? commune(world, fields.answer)
        : "the answer is a whole number from 0 to 3";
    }
    case "dig": {
      const fields = fieldsOf(input.data, []);
      return typeof fields === "string" ? fields : dig(world);
    }
    default:
      return `no such input: ${input.type}`;
  }
}

function seal(state: World, data: RunInput["data"]): Stepped<World> {
  return withFields(data, [], () => {
    const world = cloneWorld(state);
    world.ended = true;
    world.cause = "sealed";
    world.moves += 1;
    return { ok: true, state: world };
  });
}

export const zoriginzRules: GameVerifier<World> = {
  earned: earnedBy,
  id: verifierId,
  init(seed, config) {
    const fields = fieldsOf(config, []);
    return typeof fields === "string"
      ? refuse(`no such setting: ${Object.keys(config)[0] ?? ""}`)
      : { ok: true, state: startWorld(seed) };
  },
  // The chronicle's legacy, once it is sealed: the number the game shows and keeps as the player's best.
  score: (state) => (state.ended ? legacyOf(state) : null),
  step(state, input: RunInput) {
    if (state.ended) return refuse("the chronicle is sealed");
    if (input.type === "end") return seal(state, input.data);
    const world = cloneWorld(state);
    const refused = apply(world, input);
    if (refused !== null) return refuse(refused);
    world.moves += 1;
    if (!world.ended && world.moves >= maxMoves) {
      world.ended = true;
      world.cause = "moves";
    }
    return { ok: true, state: world };
  },
  version: verifierVersion,
};
