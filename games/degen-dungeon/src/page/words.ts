import { rentFirst } from "../quest.ts";
import { stages } from "../rules/course.ts";
import { clockOf, dashPar, stageOf } from "../rules/dash.ts";
import { invading, peaceable } from "../rules/invasion.ts";
import { heroes } from "../rules/heroes.ts";
import { echoAt, recklessOn } from "../rules/machine.ts";
import { evicted, lateFee, rentDue, rentOf } from "../rules/lofts.ts";
import { aboardFloor, nightTick, ticksPerSecond } from "../rules/constants.ts";
import { priceAt } from "../rules/market.ts";
import { spotNamed } from "../rules/places.ts";
import { lastDay, moonNight } from "../rules/calendar.ts";
import {
  crewWanted,
  questDone,
  questOf,
  questsOn,
  type Quest,
} from "../rules/story.ts";
import { motors, type DayState, type Weather } from "../rules/types.ts";
import {
  echoPlaces,
  echoTells,
  offers,
  helperLine,
  recruitLine,
  swapLine,
  tells,
} from "../script/cast.ts";
import { drivingLine, trialLines } from "../script/dash.ts";
import { dreams, finale } from "../script/dreams.ts";
import { questLines, talks, tunnelLine } from "../script/lines.ts";
import {
  lineLine,
  lockedOutLine,
  rentLine,
  skateLine,
  tillLine,
} from "../script/lofts.ts";
import { boroughs } from "../rules/world.ts";
import { flying } from "../rules/flight.ts";
import { powerOf, weirdOf } from "../rules/powers.ts";
import { flyingLine, weirdLines } from "../script/powers.ts";
import { danceHint } from "../script/concert.ts";
import { hungryLine } from "../script/food.ts";
import { starving } from "../rules/food.ts";
import { stories } from "../script/stories.ts";
import { skateTicks, tillOf } from "../rules/business.ts";
import { floorName, jobLine, liftLine, repoLine } from "../script/haus.ts";

// The words the page puts beside the picture: the rank's name, Pip's line for what the day is about, and what a talk says with the answers
// it offers. None of it changes the rules.
export const rankNames = [
  "Newbie",
  "Shrimp",
  "Crab",
  "Dolphin",
  "Shark",
  "Whale",
] as const;

const told = "Today's story is told. Hustle on, or go home and sleep.";

// The weather readout's words.
export const weatherNames: Readonly<Record<Weather, string>> = {
  blizzard: "Blizzard",
  clear: "Clear skies",
  fog: "Thick fog",
  gale: "Gale",
  heat: "Heatwave",
  snow: "Snow",
  storm: "Thunderstorm",
};

// A clock's ticks as minutes and seconds.
export const clockText = (ticks: number): string => {
  const seconds = Math.max(0, Math.floor(ticks / ticksPerSecond));
  return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, "0")}`;
};

// What Chaos says for a few seconds after his power, once he sees what it did this time.
export function weirdLine(day: DayState): string | null {
  const since = day.tick - day.powerAt;
  const now = day.powerAt >= 0 && since < 5 * ticksPerSecond;
  return now && powerOf(day.hero) === "weird" ? weirdLines[weirdOf(day)] : null;
}

// Pip's line on a Degen Dash: the stage, what it asks, and the clock against par.
export function dashLine(day: DayState): string | null {
  const stage = stageOf(day);
  if (stage === null) return null;
  const driving =
    stage.trial === "car" && motors.some((ride) => ride === day.ride);
  const asks = driving ? drivingLine : trialLines[stage.trial];
  return `Degen Dash ${String(day.dash)}/${String(stages.length)} · ${asks} · ${clockText(clockOf(day))} (par ${clockText(dashPar)})`;
}

// What is urgent before the story: the train or the board under the hero, a drain (or a balance that only looks drained), the rent, the
// saucers, the open tunnel, a Degen Dash on, a trip back.
function urgentLine(day: DayState): string | null {
  if (day.line !== null) return lineLine(boroughs[day.line.to] ?? "");
  if (day.floor === aboardFloor)
    return peaceable(day) || day.bag > 0
      ? "You are aboard! Walk the deck, and offer the envoy what you brought."
      : "You are aboard! Walk the deck, try the star stall, and step on the green pad to beam down.";
  if (day.elevator !== null) return liftLine(day.elevator.to);
  if (day.done.includes("repossessed") && day.tick < 30 * ticksPerSecond)
    return repoLine;
  if (day.dhJob > 0) return jobLine(day.dhJob);
  if (flying(day))
    return flyingLine(Math.ceil((day.flyUntil - day.tick) / ticksPerSecond));
  if (day.ride === "board" && !day.done.includes("did-skate"))
    return skateLine(Math.ceil((skateTicks - day.skated) / ticksPerSecond));
  // Locked out, the way to the hideout terminal is through the landlord.
  if (evicted(day)) return lockedOutLine;
  if (day.drain > 0)
    return "Your balance is draining! Race home to the hideout terminal.";
  if (day.fake) return "Check the hideout terminal at home before you panic.";
  if (rentFirst(day)) return day.pocket < rentOf(day) ? tillLine : rentLine;
  if (rentDue(day) && day.tick >= nightTick - 60 * ticksPerSecond)
    return rentLine;
  if (starving(day)) return hungryLine;
  if (invading(day))
    return peaceable(day) || day.bag > 0
      ? "Saucers over the city! Stand still in a beam and get taken up."
      : "Saucers over the city! Grab glow sticks and a pizza, or a bag of meme coins, then stand in a beam.";
  if (day.gate > 0) return tunnelLine;
  const dash = dashLine(day);
  if (dash !== null) return dash;
  if (day.loop === 0) return null;
  const echo = echoAt(day);
  return echo === null || day.done.includes(echo.id)
    ? "Bend the timeline, then sleep it off."
    : `Find your newbie self, ${echoPlaces[echo.id] ?? "somewhere in town"}.`;
}

// What one of today's quests asks: the street days' own lines, a hero's beat, the dream, the party, the last door, the tunnel.
// A crewmate's name: one of the heroes, or Bit.
export const mateName = (mate: number): string => heroes[mate]?.name ?? "Bit";

export function questLineOf(day: DayState, quest: Quest): string {
  if (quest === "beach") return tunnelLine;
  if (!quest.startsWith("beat-")) return questLines[quest] ?? told;
  const beat = Number(quest.slice(5));
  if (day.day === moonNight)
    return beat === 0 ? (dreams[day.hero]?.line ?? told) : finale.party;
  if (day.day === lastDay) return finale.genesis;
  const line = stories[day.hero]?.[day.day - 3]?.[beat]?.line ?? told;
  const wanted = beat === day.beat ? crewWanted(day) : [];
  return wanted.length === 0 ? line : line + helperLine(wanted.map(mateName));
}

// What the quest the hero is on asks; once all three are done, that the day's story is told (and on the first morning, home to bed).
export function questLine(day: DayState): string {
  const quest = questOf(day);
  if (quest !== null) return questLineOf(day, quest);
  return day.day === 1 ? (questLines.home ?? told) : told;
}

// Pip's line: what is urgent, or which of today's three quests the hero is on and what it asks.
export function goalFor(day: DayState): string {
  const urgent = urgentLine(day);
  if (urgent !== null) return urgent;
  const quests = questsOn(day.day);
  const done = quests.filter((quest) => questDone(day, quest)).length;
  const on = Math.min(done + 1, quests.length);
  return `${String(on)}/${String(quests.length)} · ${questLine(day)}`;
}

// Whether the player can see a scam's tell: frost vision, sharp smarts, or street smarts from scams already walked away from.
export const canTell = (day: DayState): boolean =>
  day.looking || (heroes[day.hero]?.smarts ?? 0) >= 4 || day.spotted >= 2;

const yesNo = ["Yes", "Walk away"] as const;

// What is waiting for an answer, and the answers, in the order the rules take them.
export function talkOf(
  day: DayState,
): { readonly answers: readonly string[]; readonly say: string } | null {
  const id = day.talk;
  if (id === null) return null;
  if (id === "beat") {
    if (day.day === moonNight && day.beat === 0) {
      const dream = dreams[day.hero];
      return dream === undefined
        ? null
        : { answers: dream.answers, say: dream.line };
    }
    const words = stories[day.hero]?.[day.day - 3]?.[day.beat];
    return words?.answers === undefined
      ? null
      : { answers: words.answers, say: words.line };
  }
  const talk = talks[id];
  const rent = (line: string): string =>
    line
      .replace("{rent}", String(rentOf(day)))
      .replace("{back}", String(rentOf(day) + lateFee))
      .replace("{till}", tillOf(day).toLocaleString("en-US"));
  if (talk !== undefined)
    return {
      answers: talk.answers.map(rent),
      say: rent(talk.say)
        .replace("{hint}", day.done.includes("concert-show") ? danceHint : "")
        .replace("{price}", String(priceAt(day.seed, day.day, day.tick)))
        .replace("{time}", clockText(day.dashTime))
        .replace("{par}", clockText(dashPar))
        .replace("{floor}", floorName(day.floor)),
    };
  const spot = spotNamed(id);
  const scam = spot?.kind === "offer" && (spot.crooked ?? day.crooked);
  const tell = scam && canTell(day) ? ` ${tells[id] ?? ""}` : "";
  const leaving = day.crew.length >= 2 ? day.crew[0] : undefined;
  const name = spot?.label ?? "Someone";
  const say =
    offers[id] ??
    (leaving === undefined
      ? recruitLine(name)
      : swapLine(name, mateName(leaving)));
  const newbie =
    id === "echo-wake"
      ? `${echoTells[recklessOn(day) ? "reckless" : "careful"]} `
      : "";
  return { answers: yesNo, say: `${newbie}${say}${tell}` };
}
