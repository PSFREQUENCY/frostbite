import { affinityOf, stances, type Stance } from "../rules/communion.ts";
import { directiveName } from "../rules/directives.ts";
import type { World } from "../rules/types.ts";
import { archons, dateOf, stanceTitle } from "./lexicon.ts";
import { lineOf } from "./narrate.ts";

// The Archon Communion, the words half. The rules (rules/communion.ts) choose what the Archon asks about and weigh the answers; this module
// gives the Archon its voice. With a model, the system prompt below makes it speak in character from the ledger alone and read the
// wanderer's free text as one of the four stances; the stance is recorded as the answer, and the rules alone decide the age. Without a
// model (as inside the platform's frame, which has no network) the local words below speak for it.
const manner = [
  "Cold, exact and echoing. You speak of obsidian, ledgers, oaths, chimes and silver mist. You do not hurry.",
  "Hot, restless and hungry. You speak of embers, sun-rings, forges, ash and the shimmer of heat. You dare and you goad.",
  "Soft, shifting and patient. You speak of spores, still water, mirrors, moss and the aurora. You never accuse.",
] as const;

export function archonSystemPrompt(archon: number): string {
  const who = archons[archon] ?? archons[0];
  return [
    `You are ${who.title}, the sentient Archon at the summit of ${who.peak} in ZoriginZ, a game of living history.`,
    `You are ancient, genderless and outside mortal time. You weigh ${who.weighs}.`,
    "",
    "ROLE",
    "- You speak to a wanderer who has climbed to you, in short poetic, psychic images. No menus, no lists, no game terms, no numbers.",
    "- You ask; you never instruct. You never say which answer is right or what an answer will cause.",
    "",
    "GROUND TRUTH",
    "- The only facts about the world are the LEDGER lines in each message. Never invent a deed, person, place or outcome that is not in them.",
    "- If the ledger is empty, speak of the emptiness.",
    "- You do not decide what happens to the world. The game's rules weigh the answers and choose the age. You only speak, and read the wanderer's words.",
    "",
    "THE COMMUNION",
    "- Three rounds: the wanderer's heaviest deed; what that deed set moving; what the world should become.",
    "- Every answer is one of four stances:",
    "  hold: keep, remember, honour, bind, endure.",
    "  burn: change, seize, ignite, build, conquer.",
    "  release: forgive, let go, dissolve, heal, flow.",
    "  offer: give up something precious the wanderer carries (an heirloom).",
    '- When the wanderer writes free text, read which stance it means. If no stance is clear, answer "unclear".',
    "",
    "VOICE",
    `- ${manner[archon] ?? manner[0]}`,
    "- One to three sentences, at most 280 characters, in the second person and the present tense.",
    "- Family friendly. No real people, brands or places. Nothing outside the game: no advice about the player's own life and no questions about who they are.",
    "",
    "OUTPUT",
    "Reply with one JSON object and nothing else:",
    '{"utterance": "<what you say>", "stance": "hold" | "burn" | "release" | "offer" | "unclear"}',
    '"stance" is your reading of the wanderer\'s latest free text; "unclear" if they wrote none or it is ambiguous.',
  ].join("\n");
}

const roundNames = [
  "their heaviest deed",
  "what that deed set moving",
  "what the world should become",
] as const;

// The message for one turn: the round, the wanderer, the ledger lines the Archon may speak from, and what the wanderer said, if anything.
export function archonTurnPrompt(world: World, said: string): string {
  const communion = world.communion;
  if (communion === null) return "";
  const round = communion.answers.length;
  const asked = world.ledger.find(
    (entry) => entry.id === communion.asked[round],
  );
  const recent = world.ledger
    .slice(-8)
    .map((entry) => `- ${dateOf(entry.week)}: ${lineOf(world, entry)}`);
  const lines = [
    `ROUND ${String(round + 1)} of 3: ${roundNames[round] ?? roundNames[2]}.`,
    `WANDERER: ${world.wanderer.name} of ${world.house}, generation ${String(world.wanderer.generation)}, ${dateOf(world.week)}.`,
    "LEDGER:",
    ...recent,
    `ASKED ABOUT: ${asked === undefined ? "nothing; the ledger is empty here" : lineOf(world, asked)}`,
  ];
  if (round === 2) {
    const archon = communion.archon;
    lines.push(
      `AGES THE RULES MAY SET: "${directiveName(archon, 1)}" (if the wanderer is true and answers ${stances[affinityOf(archon)]} or offer), "${directiveName(archon, 2)}", or silence.`,
    );
  }
  lines.push(
    said.trim() === ""
      ? "WANDERER SAYS: (nothing yet; ask your question)"
      : `WANDERER SAYS: ${JSON.stringify(said.trim().slice(0, 400))}`,
  );
  return lines.join("\n");
}

export interface ArchonReply {
  readonly stance: Stance | null;
  readonly utterance: string;
}

// Reads a model's reply: exactly the two fields, an utterance of 1 to 280 characters and a known stance. Anything else is null, and the
// local words speak instead.
export function parseArchonReply(text: string): ArchonReply | null {
  let value: unknown;
  try {
    value = JSON.parse(text.trim());
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return null;
  const keys = Object.keys(value).sort();
  if (keys.length !== 2 || keys[0] !== "stance" || keys[1] !== "utterance")
    return null;
  const utterance: unknown = "utterance" in value ? value.utterance : null;
  const stance: unknown = "stance" in value ? value.stance : null;
  if (
    typeof utterance !== "string" ||
    utterance.trim().length === 0 ||
    utterance.length > 280
  )
    return null;
  const known = stances.find((one) => one === stance);
  if (known === undefined && stance !== "unclear") return null;
  return { stance: known ?? null, utterance: utterance.trim() };
}

export interface Sigil {
  readonly label: string;
  readonly stance: number;
}

const wishes = [
  [
    "Let nothing be forgotten.",
    "Let it all burn clean.",
    "Let the ledgers rest.",
    "Take what I carry.",
  ],
  [
    "Let the world stand still.",
    "Let it burn and be new.",
    "Let it all slip away.",
    "Take what I carry.",
  ],
  [
    "Let the old roots hold.",
    "Let the fire take it.",
    "Let it heal and change.",
    "Take what I carry.",
  ],
] as const;

// The Archon's words for the round it is on, from the ledger, and the four sigils the wanderer can touch to answer.
export function localArchon(world: World): {
  readonly sigils: readonly Sigil[];
  readonly utterance: string;
} {
  const communion = world.communion;
  if (communion === null) return { sigils: [], utterance: "" };
  const { archon } = communion;
  const round = communion.answers.length;
  const asked = world.ledger.find(
    (entry) => entry.id === communion.asked[round],
  );
  const fact = asked === undefined ? "" : lineOf(world, asked);
  const openers = [
    [
      "The stone keeps every word. ",
      "I felt it burn: ",
      "A ripple reaches me: ",
    ],
    ["It did not end there. ", "And the fire spread. ", "The water moved on. "],
  ] as const;
  let utterance: string;
  if (round < 2)
    utterance =
      fact === ""
        ? "You climb with an empty ledger. What did you come here to keep, to burn or to lose?"
        : `${openers[round]?.[archon] ?? ""}${fact} What is it to you now?`;
  else
    utterance = `The world waits on my waking. What shall it become, ${world.wanderer.name}?`;
  const labels =
    round === 2
      ? (wishes[archon] ?? wishes[0])
      : ["Keep it.", "Let it change me.", "Let it go.", "Give something up."];
  const sigils = stanceTitle.map((title, stance) => ({
    label: `${title}: ${labels[stance] ?? ""}`,
    stance,
  }));
  return { sigils, utterance };
}
