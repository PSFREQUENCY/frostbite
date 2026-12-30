import {
  defaultSound,
  parseSound,
  type SoundSettings,
} from "@frostbite/game-sdk/audio/settings";

import { eraOf, lastDay, moonNight, stormEra } from "./rules/calendar.ts";
import { maxLoops } from "./rules/constants.ts";
import { beamupsToday } from "./rules/invasion.ts";
import { keepsCar } from "./rules/deal.ts";
import { scoreOf } from "./rules/heat.ts";
import { rentDue, topLoft } from "./rules/lofts.ts";
import {
  earnedBy,
  milestoneIds,
  skills as topSkills,
} from "./rules/milestones.ts";
import { guest, heroes } from "./rules/heroes.ts";
import type { DayState } from "./rules/types.ts";

// What the platform is asked to remember: the best day, the story day the player is on, the hero the game is played with, whether that
// hero has been chosen, whether Slip is unlocked, whether the story has been won (a last day ended on SHA Beach), the Time Machine
// (whether it is open, how many trips back there have been, and how they have bent the timeline), the lantern wish sent up on the last
// story day, and the sound settings. Anything handed back is untrusted and is checked field by field.
export interface Progress {
  // Beam-ups with the visitors over all the days played (`invasion.ts`); thirteen leave the hero a saucer.
  readonly beamups: number;
  readonly best: number;
  readonly day: number;
  // Moon Night's dream (1 or 2), which the last day's beach ending tells; 0 before it is dreamt.
  readonly dream: number;
  // How many times each badge has been earned, over every day played (a badge can be done again: `page/badges.ts`).
  readonly earned: Readonly<Record<string, number>>;
  readonly fate: number;
  readonly hero: number;
  // The Fancy Lot's hover car held for the next story day, or taken back from it for want of a Diamond Hands job, and the sky penthouse's
  // keycard (`rules/deal.ts`).
  readonly hover: boolean;
  readonly repo: boolean;
  readonly keycard: boolean;
  // Whether the player has made a Nakasato ID at the kiosk (`stores.ts`), which every story day after carries.
  readonly idCard: boolean;
  // The loft's upgrades bought so far (`rules/lofts.ts`), which every story day after carries.
  readonly loft: number;
  readonly loops: number;
  // Whether the Time Machine is open: the next day is a trip back to day one.
  readonly machine: boolean;
  // Whether the last story day ended with its rent unpaid, so the next one wakes on the kerb.
  readonly owed: boolean;
  readonly seen: boolean;
  // The top skills mastered so far, one bit each (`rules/mastery.ts`), which every story day after carries.
  readonly skills: number;
  readonly slip: boolean;
  readonly sound: SoundSettings;
  // The music picked from the nine tunes (`music.ts`).
  readonly track: number;
  // The lantern wish (1 to 4) the last story day sent up, which the next one carries; 0 for none.
  readonly wish: number;
  readonly won: boolean;
}

// Every top skill mastered, as bits.
const allSkills = (1 << topSkills.length) - 1;

export const freshProgress: Progress = {
  beamups: 0,
  best: 0,
  day: 1,
  dream: 0,
  earned: {},
  fate: 0,
  // The ring opens on the guest.
  hero: guest,
  hover: false,
  idCard: false,
  keycard: false,
  loft: 0,
  loops: 0,
  machine: false,
  owed: false,
  repo: false,
  seen: false,
  skills: 0,
  slip: false,
  // Louder than the SDK's default, for a city this busy.
  sound: { ...defaultSound, volume: 0.85 },
  track: 0,
  wish: 0,
  won: false,
};

const whole = (
  value: unknown,
  low: number,
  high: number,
  otherwise: number,
): number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= low &&
  value <= high
    ? value
    : otherwise;

// The badge counts, each a known badge's id with a whole number.
const countsOf = (value: unknown): Readonly<Record<string, number>> =>
  typeof value === "object" && value !== null
    ? Object.fromEntries(
        Object.entries(value).filter(
          (entry): entry is [string, number] =>
            milestoneIds.includes(entry[0]) && whole(entry[1], 1, 9_999, 0) > 0,
        ),
      )
    : {};

export function restore(saved: unknown): Progress {
  if (typeof saved !== "object" || saved === null) return freshProgress;
  const fields: Readonly<Record<string, unknown>> = { ...saved };
  return {
    best: whole(fields.best, 0, Number.MAX_SAFE_INTEGER, 0),
    beamups: whole(fields.beamups, 0, 99, 0),
    day: whole(fields.day, 1, lastDay, 1),
    dream: whole(fields.dream, 0, 2, 0),
    earned: countsOf(fields.earned),
    fate: whole(fields.fate, -99, 99, 0),
    hero: whole(fields.hero, 0, heroes.length - 1, freshProgress.hero),
    hover: fields.hover === true,
    idCard: fields.idCard === true,
    keycard: fields.keycard === true,
    loft: whole(fields.loft, 0, topLoft, 0),
    skills: whole(fields.skills, 0, allSkills, 0),
    loops: whole(fields.loops, 0, 99, 0),
    machine: fields.machine === true,
    owed: fields.owed === true,
    repo: fields.repo === true && fields.hover !== true,
    seen: fields.seen === true,
    slip: fields.slip === true,
    sound:
      fields.sound === undefined
        ? freshProgress.sound
        : parseSound(fields.sound),
    track: whole(fields.track, 0, 8, 0),
    wish: whole(fields.wish, 0, 4, 0),
    won: fields.won === true,
  };
}

// The progress after a day: the best day kept, the next story day opened by any day lived to its end (slept on, or played to nightfall),
// each badge it earned counted again, and Slip unlocked by playing the airdrop. The Time Machine opens when the statue takes the hero or the last day ends on SHA Beach; a trip back closes it, adds what it
// did to the timeline, and starts the story again from day one.
export function afterDay(
  progress: Progress,
  day: DayState,
): { readonly newBest: boolean; readonly progress: Progress } {
  const score = scoreOf(day);
  const trip = day.loop > 0;
  const won = day.cause === "beach";
  // Every story day lived to its end opens the next one, quests done or not, so the seven days always move on (the strip on the page
  // shows how many are left); a day ended caught, frozen or given up is played again.
  const lived = day.cause === "home" || day.cause === "timeout";
  const counts: Record<string, number> = { ...progress.earned };
  for (const id of earnedBy(day))
    counts[id] = Math.min(9_999, (counts[id] ?? 0) + 1);
  const next =
    trip || day.cause === "abducted"
      ? 1
      : lived && day.day === progress.day
        ? Math.min(lastDay, progress.day + 1)
        : progress.day;
  return {
    newBest: score > progress.best,
    progress: {
      ...progress,
      best: Math.max(progress.best, score),
      // Taken up by the saucers, the hero wakes at the start of the story again.
      day: next,
      beamups: Math.min(99, progress.beamups + beamupsToday(day)),
      earned: counts,
      dream:
        trip || day.cause === "abducted"
          ? 0
          : day.day === moonNight && day.dream > 0
            ? day.dream
            : progress.dream,
      fate: trip
        ? Math.max(-99, Math.min(99, progress.fate + day.fate))
        : progress.fate,
      idCard: progress.idCard || day.idCard,
      // The hover car stays for a story day that ran a Diamond Hands job (or made the deal); the penthouse, once bought, is kept.
      hover: !trip && keepsCar(day),
      repo: !trip && day.hover && !keepsCar(day),
      keycard: progress.keycard || day.keycard,
      loft: trip ? progress.loft : Math.max(progress.loft, day.loft),
      skills: trip ? progress.skills : progress.skills | day.mastered,
      // Rent left unpaid is owed on the next story day, from the second on; a trip back starts the story again, with nothing owed.
      owed: !trip && next > 1 && rentDue(day),
      loops: Math.min(99, progress.loops + (trip ? 1 : 0)),
      machine: !trip && (progress.machine || won || day.cause === "machine"),
      slip: progress.slip || (eraOf(day.day) === stormEra && day.storm > 0),
      wish: trip || day.cause === "abducted" ? 0 : day.wish,
      won: progress.won || won,
    },
  };
}

// Whether the next run offers the hero ring: the first day of a game, before a hero is chosen, and every day once the story is won.
// Until then the game is played with the one hero chosen at its start.
export const choosing = (progress: Progress): boolean =>
  !progress.seen || progress.won;

// The day the first screen begins: a trip back to day one while the Time Machine is open, or the story day the player is on.
// A story day carries the timeline the trips back have left, as far as the rules take it, last night's lantern wish and the player's ID.
export const nextRun = (
  progress: Progress,
): {
  readonly beamups: number;
  readonly boon: number;
  readonly day: number;
  readonly dream: number;
  readonly fate: number;
  readonly hover: boolean;
  readonly idCard: boolean;
  readonly keycard: boolean;
  readonly loft: number;
  readonly loop: number;
  readonly owed: boolean;
  readonly repo: boolean;
  readonly skills: number;
  readonly won: boolean;
} =>
  progress.machine
    ? {
        beamups: progress.beamups,
        boon: 0,
        day: 1,
        dream: 0,
        fate: 0,
        hover: false,
        idCard: false,
        keycard: false,
        loft: 0,
        loop: Math.min(maxLoops, progress.loops + 1),
        owed: false,
        repo: false,
        skills: 0,
        won: progress.won,
      }
    : {
        beamups: progress.beamups,
        boon: progress.wish,
        day: progress.day,
        dream: progress.day === lastDay ? progress.dream : 0,
        fate: Math.max(-9, Math.min(9, progress.fate)),
        hover: progress.hover,
        idCard: progress.idCard,
        keycard: progress.keycard,
        loft: progress.loft,
        loop: 0,
        owed: progress.owed && progress.day > 1,
        repo: progress.repo && !progress.hover,
        skills: progress.skills,
        won: progress.won,
      };
