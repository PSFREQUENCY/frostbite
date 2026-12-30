import { refuse, tickNamed, withFields } from "@frostbite/game-sdk/run-inputs";
import type { GameVerifier, RunInput } from "@frostbite/game-sdk/run-record";

import { act, gait, look, pick } from "./acts.ts";
import { lastDay } from "./calendar.ts";
import { lift } from "./climb.ts";
import {
  maxInputs,
  maxLoops,
  maxTicks,
  verifierId,
  verifierVersion,
} from "./constants.ts";
import { advance, startDay } from "./day.ts";
import { shoot } from "./freeze.ts";
import { scoreOf } from "./heat.ts";
import { heroes } from "./heroes.ts";
import { penthouseBed } from "./deal.ts";
import { kerbOf, topLoft } from "./lofts.ts";
import { usePower } from "./powers.ts";
import { earnedBy, skills } from "./milestones.ts";
import type { DayState, Draft } from "./types.ts";

// The rules, as a pure state machine: the same seed, settings and inputs always play a day out the same way, which is what lets the
// platform replay a run it issued a seed for. A run is one day of one hero.
//
// Settings: `hero` (0 to 10, see `heroes.ts`) and `day` (1 to 5, the story day, which fixes what the hero starts with). A trip back through
// the Time Machine adds `loop` (1 to 9) and is always to day 1 (see `machine.ts`). A story day may carry the timeline those trips left,
// `fate` (-9 to 9), which moves the starting pocket a hundred DUN a step, and last night's lantern wish, `boon` (1 to 4), which the seed
// may answer (see `day.ts`). Once the story has been won (a last day ended on SHA Beach) every day adds `won` (1), which wakes the
// statues' masks (`statues.ts`). A story day may add `idcard` (1) once a Nakasato ID has been made (`stores.ts`).
// Inputs, each with the `tick` it was made on: `move` `{ dir }` holds a heading (0 to 15, or -1 to stand); `gait` `{ mode }` walks (0),
// runs (1), crouches (2) or crawls (3); `act` uses the nearest spot; `pick` `{ choice }` answers what is waiting (0 yes and 1 no to an
// offer, or one of up to five answers to a talk); `lift` `{ by }` takes a helicopter up or down a level, or on foot climbs a wall a storey
// up or down (1 or -1); `look` turns frost vision on or off; `shoot` fires the freeze ray along the last heading moved (`freeze.ts`);
// `end` closes the day. Between inputs the day runs on by itself (`advance`). A day that is not closed counts as it
// stands at its last input.
const fieldsFor = new Map<string, readonly string[]>([
  ["act", ["tick"]],
  ["end", ["tick"]],
  ["gait", ["mode", "tick"]],
  ["lift", ["by", "tick"]],
  ["look", ["tick"]],
  ["move", ["dir", "tick"]],
  ["pick", ["choice", "tick"]],
  ["shoot", ["tick"]],
  ["power", ["tick"]],
]);

const settings: readonly string[] = [
  "beamups",
  "boon",
  "day",
  "dream",
  "fate",
  "hero",
  "hover",
  "idcard",
  "keycard",
  "loft",
  "loop",
  "owed",
  "repo",
  "skills",
  "won",
];

const whole = (value: unknown, low: number, high: number): number | null =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= low &&
  value <= high
    ? value
    : null;

function change(
  day: Draft,
  type: string,
  fields: Readonly<Record<string, unknown>>,
): string | null {
  if (type === "act") return act(day);
  if (type === "look") return look(day);
  if (type === "gait") {
    const mode = whole(fields.mode, 0, 3);
    return mode === null ? "mode must be 0 to 3" : gait(day, mode);
  }
  if (type === "move") {
    const dir = whole(fields.dir, -1, 15);
    if (dir === null) return "dir must be a heading from -1 to 15";
    day.dir = dir;
    if (dir >= 0) day.facing = dir;
    return null;
  }
  if (type === "shoot") return shoot(day);
  if (type === "power") return usePower(day);
  if (type === "pick") {
    const choice = whole(fields.choice, 0, 4);
    return choice === null ? "choice must be 0 to 4" : pick(day, choice);
  }
  const by = whole(fields.by, -1, 1);
  return by === null || by === 0 ? "by must be 1 or -1" : lift(day, by);
}

export const degenRules: GameVerifier<DayState> = {
  earned: earnedBy,
  id: verifierId,
  init(seed, config) {
    const keys = Object.keys(config);
    if (
      !keys.includes("day") ||
      !keys.includes("hero") ||
      keys.some((key) => !settings.includes(key))
    )
      return refuse(
        "a day takes a day and a hero, and may add loop, fate, boon, dream, beamups, idcard, loft, owed, hover, keycard, repo, skills or won",
      );
    const hero = whole(config.hero, 0, heroes.length - 1);
    const day = whole(config.day, 1, lastDay);
    const loop = keys.includes("loop") ? whole(config.loop, 1, maxLoops) : 0;
    const fate = keys.includes("fate") ? whole(config.fate, -9, 9) : 0;
    const boon = keys.includes("boon") ? whole(config.boon, 1, 4) : 0;
    const won = keys.includes("won") ? whole(config.won, 1, 1) : 0;
    // Moon Night's dream (1 or 2) is carried into the last day, where the beach's ending tells it.
    const dream = keys.includes("dream") ? whole(config.dream, 1, 2) : 0;
    // Beam-ups on earlier days, for the visitors' saucer (`invasion.ts`).
    const beamups = keys.includes("beamups") ? whole(config.beamups, 1, 99) : 0;
    if (beamups === null) return refuse("beamups are 1 to 99");
    // A Nakasato ID made on an earlier day (`stores.ts`).
    const idcard = keys.includes("idcard") ? whole(config.idcard, 1, 1) : 0;
    if (idcard === null) return refuse("idcard is 1 once an ID is made");
    // The loft's upgrades bought on earlier days (`lofts.ts`).
    const loft = keys.includes("loft") ? whole(config.loft, 1, topLoft) : 0;
    if (loft === null) return refuse("loft is 1 to 3, the upgrades bought");
    // Yesterday's rent, unpaid: the hero wakes on the kerb (`lofts.ts`).
    const owed = keys.includes("owed") ? whole(config.owed, 1, 1) : 0;
    if (owed === null || (owed > 0 && (day === null || day < 2)))
      return refuse("owed is 1, from the second day on");
    // The Fancy Lot's hover car kept from yesterday, or taken back for want of a Diamond Hands job; the sky penthouse owned (`deal.ts`).
    const hover = keys.includes("hover") ? whole(config.hover, 1, 1) : 0;
    const repo = keys.includes("repo") ? whole(config.repo, 1, 1) : 0;
    const keycard = keys.includes("keycard") ? whole(config.keycard, 1, 1) : 0;
    if (hover === null || repo === null || hover + repo > 1)
      return refuse("hover or repo is 1, not both");
    if (keycard === null)
      return refuse("keycard is 1 once the penthouse is bought");
    // The top skills mastered on earlier days, one bit each (`mastery.ts`).
    const mastered = keys.includes("skills")
      ? whole(config.skills, 1, (1 << skills.length) - 1)
      : 0;
    if (mastered === null)
      return refuse("skills are the top skills mastered, one bit each");
    if (won === null) return refuse("won is 1 once the story is won");
    if (hero === null || day === null)
      return refuse("hero must be 0 to 9 and day 1 to 7");
    if (dream === null || (dream > 0 && day !== lastDay))
      return refuse("a dream is 1 or 2, carried into the last day");
    if (fate === null) return refuse("fate must be -9 to 9");
    if (loop === null || (loop > 0 && day !== 1))
      return refuse("a trip back is loop 1 to 9, and always to day 1");
    if (
      loop > 0 &&
      (keys.includes("fate") ||
        keys.includes("boon") ||
        idcard + loft + owed + hover + repo + keycard + mastered > 0)
    )
      return refuse(
        "a trip back starts fresh, with no fate, boon, ID, loft, car, keycard or rent owed",
      );
    return boon === null
      ? refuse("a boon is last night's wish, 1 to 4")
      : {
          ok: true,
          state: {
            ...startDay(seed, hero, day, loop, fate, boon, won === 1),
            beamups,
            dream,
            idCard: idcard === 1,
            loft,
            hover: hover === 1,
            keycard: keycard === 1,
            mastered,
            ...(keycard > 0 ? penthouseBed : {}),
            ...(owed > 0 ? { ...kerbOf(hero), floor: 0 } : {}),
            ...(repo > 0
              ? {
                  done: [...(owed > 0 ? kerbOf(hero).done : []), "repossessed"],
                }
              : {}),
          },
        };
  },
  // What the day made, once it is over: the number the game shows and keeps as the player's best day.
  score: (state) => (state.ended ? scoreOf(state) : null),
  step(state, input: RunInput) {
    if (state.ended) return refuse("the day has ended");
    const names = fieldsFor.get(input.type);
    if (names === undefined) return refuse(`no such input: ${input.type}`);
    return withFields(input.data, names, (fields) => {
      const tick = tickNamed(fields.tick, state.tick, maxTicks);
      if (typeof tick === "string") return refuse(tick);
      const now = advance(state, tick);
      if (input.type === "end")
        return {
          ok: true,
          state: now.ended ? now : { ...now, cause: "closed", ended: true },
        };
      if (now.ended) return refuse("the day ended before this");
      if (now.inputs >= maxInputs) return refuse("the day's record is full");
      const day: Draft = { ...now, inputs: now.inputs + 1 };
      const reason = change(day, input.type, fields);
      return reason === null ? { ok: true, state: day } : refuse(reason);
    });
  },
  version: verifierVersion,
};
