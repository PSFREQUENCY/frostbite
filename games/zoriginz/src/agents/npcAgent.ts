import { ageOf } from "../rules/people.ts";
import { verbs, type Person, type Verb, type World } from "../rules/types.ts";
import { dateOf, roleTitle } from "./lexicon.ts";
import { lineOf } from "./narrate.ts";
import { moodOf } from "./speech.ts";

// The NPC agent, for a model: a prompt that gives a person their persona, their stake in the economy and the top ledger lines about them,
// and a strict parser for what comes back. The model writes what the person says and thinks, and may read the player's free text as one
// deed; the deed it proposes is only a proposal, checked and decided by the rules like any other.
const traitWords: readonly (readonly [number, string])[] = [
  [1, "pragmatic"],
  [2, "vengeful"],
  [4, "devout"],
  [8, "kind"],
  [16, "greedy"],
  [32, "brave"],
  [64, "fearful"],
  [128, "curious"],
];

export const traitsOf = (person: Person): readonly string[] =>
  traitWords
    .filter(([bit]) => (person.traits & bit) !== 0)
    .map(([, word]) => word);

export function npcSystemPrompt(world: World, person: Person): string {
  return [
    `You are ${person.name}, ${roleTitle[person.role]}, ${String(ageOf(person, world.week))} years old, in a game of living history called ZoriginZ.`,
    `Your nature: ${traitsOf(person).join(" and ")}. Your need: ${person.need}.`,
    `How you feel about ${world.house}, the wanderer's line: trust ${String(person.trust)}, fear ${String(person.fear)}, grudge ${String(person.grudge)} (each -100 to 100).`,
    "Speak only from the facts you are given. Never invent deeds, people or places that are not in the LEDGER lines.",
    "Say one to three short, vivid sentences, as this person would, and one private thought the wanderer might read in your face.",
    "Family friendly. No real people, brands or places.",
    "Reply with one JSON object and nothing else:",
    '{"spokenDialogue": "<1-3 sentences>", "internalThought": "<one sentence>", "proposedIntent": null | {"verb": "<deed>", "good": "<good or empty>"}}',
    `"proposedIntent" is your reading of the wanderer's words as one deed (${verbs.join(", ")}), or null if they only talked.`,
  ].join("\n");
}

// The turn: the place and season, the economy's stress, the ledger lines that name this person (newest five), and what the wanderer said.
export function npcTurnPrompt(
  world: World,
  person: Person,
  said: string,
): string {
  const place = world.known.find((one) => one.people.includes(person));
  const about = world.ledger
    .filter(
      (entry) =>
        entry.who === person.name && entry.place === (place?.name ?? ""),
    )
    .slice(-5);
  return [
    `PLACE: ${place?.name ?? "the road"}, ${dateOf(world.week)}. Mood: ${moodOf(person)}.`,
    place === undefined
      ? "ECONOMY: unknown."
      : `ECONOMY: food ${String(place.food)}, coin ${String(place.coin)}, unrest ${String(place.unrest)}, banditry ${String(place.banditry)}.`,
    "LEDGER:",
    ...(about.length === 0
      ? ["- (nothing yet)"]
      : about.map(
          (entry) => `- ${dateOf(entry.week)}: ${lineOf(world, entry)}`,
        )),
    `WANDERER SAYS: ${JSON.stringify(said.trim().slice(0, 400))}`,
  ].join("\n");
}

export interface NpcReply {
  readonly intent: { readonly good: string; readonly verb: Verb } | null;
  readonly spoken: string;
  readonly thought: string;
}

const text = (value: unknown, most: number): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= most;

function intentOf(value: unknown): NpcReply["intent"] | undefined {
  if (value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) return undefined;
  const verb: unknown = "verb" in value ? value.verb : undefined;
  const good: unknown = "good" in value ? value.good : "";
  const known = verbs.find((one) => one === verb);
  if (
    known === undefined ||
    typeof good !== "string" ||
    Object.keys(value).length > 2
  )
    return undefined;
  return { good, verb: known };
}

// Reads a model's reply strictly; anything malformed is null, and the local voice speaks instead.
export function parseNpcReply(raw: string): NpcReply | null {
  let value: unknown;
  try {
    value = JSON.parse(raw.trim());
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return null;
  if (Object.keys(value).length !== 3) return null;
  const spoken: unknown =
    "spokenDialogue" in value ? value.spokenDialogue : undefined;
  const thought: unknown =
    "internalThought" in value ? value.internalThought : undefined;
  const intent = intentOf(
    "proposedIntent" in value ? value.proposedIntent : undefined,
  );
  if (!text(spoken, 300) || !text(thought, 200) || intent === undefined)
    return null;
  return { intent, spoken: spoken.trim(), thought: thought.trim() };
}
