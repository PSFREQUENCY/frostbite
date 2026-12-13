import { leaderSpeech } from "../agents/speech.ts";
import { archons, bandTitle, dateOf } from "../agents/lexicon.ts";
import { lineOf } from "../agents/narrate.ts";
import type { Voice } from "../agents/voice.ts";
import { peakAt } from "../rules/chunks.ts";
import { lackFor } from "../rules/expedition.ts";
import { mercsOf } from "../rules/standoff.ts";
import { here } from "../rules/settlements.ts";
import type { Entry, World } from "../rules/types.ts";
import type { Choice } from "../screen/rings.ts";
import { climbHint } from "./journey.ts";
import type { VoiceOverlay } from "./voice.ts";

// The narrator decides who speaks after a choice and what they say: the person dealt with, the Chronicler when the wheel turns, the
// Archon at its summit, a bandit leader at the gate, or the plain line of the heaviest thing that happened. Words come from the Voice
// (local now, a model later); facts come only from the ledger and the state.
const capital = (text: string): string =>
  text === "" ? text : `${text.slice(0, 1).toUpperCase()}${text.slice(1)}`;

export const refusalLine = (reason: string): string => `${capital(reason)}.`;

export function openingLine(world: World): string {
  const place = here(world);
  return `${dateOf(world.week)}. ${world.wanderer.name} of ${world.house}, twenty years old, walks into ${place?.name ?? "the world"}. Every soul here will remember what you do.`;
}

// At a peak's foot: which peak, when, what the wanderer carries up, and how to climb.
function foot(world: World, peak: number): string {
  return `The foot of ${archons[peak]?.peak ?? "the peak"}, ${dateOf(world.week)}. Provisions ${String(world.wanderer.provisions)}, warmth ${String(world.wanderer.warmth)}. ${capital(climbHint())}.`;
}

function arrival(world: World): string {
  const place = here(world);
  const peak = peakAt(world.seed, world.x, world.y);
  if (peak >= 0 && world.climb.band === 0) return foot(world, peak);
  if (place !== undefined)
    return `${place.name}, ${dateOf(world.week)}. ${String(place.population)} souls; ${place.prosperity >= 60 ? "lanterns in the windows" : place.prosperity >= 30 ? "a wary quiet" : "ash on the wind"}.`;
  if (world.climb.band > 0)
    return `${capital(bandTitle[world.climb.peak]?.[world.climb.band] ?? "the mountain")} of ${archons[world.climb.peak]?.peak ?? "the peak"}.`;
  return `The open road, ${dateOf(world.week)}. Provisions ${String(world.wanderer.provisions)}, warmth ${String(world.wanderer.warmth)}.`;
}

// Why a climb was driven back, read from the wanderer as they set out: what they went up without, or (with all of it) a storm's extra cost.
const wants: Readonly<Record<string, string>> = {
  lantern: "They had no spirit-lantern for the heights.",
  pitons: "They had no pitons for the rock.",
  provisions: "They had too few provisions.",
  rope: "They had no rope.",
  skill: "Their other climbing skills fell short.",
  warmth: "They had too little warmth against the cold.",
};
function turnedBack(before: World, entry: Entry): string {
  const peak =
    before.climb.band > 0
      ? before.climb.peak
      : peakAt(before.seed, before.x, before.y);
  const lack = lackFor(before, peak, entry.size, false);
  if (lack === null) return "A storm turned them back.";
  return wants[lack] ?? `Their ${lack} was not yet equal to it.`;
}

// The single most telling entry of a choice's news, for a line when no one speaks.
function headline(news: readonly Entry[]): Entry | undefined {
  const order = [
    "age",
    "silence",
    "summit",
    "lost",
    "relic",
    "climb-fail",
    "mended",
    "bandit-rise",
    "succession",
    "drove-out",
    "robbed",
  ];
  for (const kind of order) {
    const found = news.find((entry) => entry.kind === kind);
    if (found !== undefined) return found;
  }
  return news[news.length - 1];
}

// After a journey: how long the road was and where it ended. A journey cut short in a village says why: provisions are low there.
export function journeyLine(before: World, after: World): string {
  const weeks = after.week - before.week;
  const road = `${weeks === 1 ? "A week" : `${String(weeks)} weeks`} on the road.`;
  const short =
    here(after) !== undefined && after.wanderer.provisions <= 2
      ? " Buy provisions here before going on."
      : "";
  return `${road} ${arrival(after)}${short}`;
}

export async function narrate(
  voice: Voice,
  overlay: VoiceOverlay,
  choice: Choice,
  before: World,
  after: World,
  news: readonly Entry[],
): Promise<void> {
  const leader =
    after.standoff >= 0
      ? here(after)?.people.find((one) => one.id === after.standoff)
      : undefined;
  if (leader !== undefined && before.standoff !== after.standoff) {
    const wrong = after.ledger.find((entry) => entry.id === leader.wrongedBy);
    const speech = leaderSpeech(
      after,
      leader,
      wrong === undefined ? "" : lineOf(after, wrong),
      mercsOf(leader),
    );
    overlay.say(leader.name, speech.spoken, speech.thought);
    return;
  }
  if (after.communion !== null) {
    const words = await voice.archon(after, "");
    overlay.say(
      capital(archons[after.communion.archon]?.title ?? "The Archon"),
      words.utterance,
      "",
    );
    return;
  }
  if (choice.kind === "wait") {
    overlay.era(await voice.chronicle(after, before.week));
    return;
  }
  if (choice.kind === "journey") {
    overlay.narrate(journeyLine(before, after));
    return;
  }
  const top = headline(news);
  if (choice.kind === "act" && top?.kind !== "succession") {
    const person = here(after)?.people.find((one) => one.id === choice.target);
    if (person !== undefined) {
      const speech = await voice.person(after, person, choice.verb, "");
      overlay.say(person.name, speech.spoken, speech.thought);
      return;
    }
  }
  if (top !== undefined && top.kind !== "arrive" && top.kind !== "base-camp")
    overlay.narrate(
      top.kind === "climb-fail"
        ? `${lineOf(after, top)} ${turnedBack(before, top)}`
        : lineOf(after, top),
    );
  else
    overlay.narrate(
      top?.kind === "base-camp"
        ? `${lineOf(after, top)} ${capital(climbHint())}.`
        : arrival(after),
    );
}
