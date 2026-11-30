import { hash } from "../rules/noise.ts";
import { has } from "../rules/people.ts";
import {
  trait,
  verbs,
  type Person,
  type Verb,
  type World,
} from "../rules/types.ts";
import { roleTitle } from "./lexicon.ts";

// The local voice of the people: what a person says when the wanderer deals with them, and the thought a composed wanderer can read in
// their face. It is chosen from the person's mood (warm, wary, afraid or hostile), the deed and its outcome, varied by a hash so the same
// moment always reads the same way. A model can replace this voice (see npcAgent.ts); the rules never depend on what is said.
export interface Speech {
  readonly spoken: string;
  readonly thought: string;
}

export type Mood = "afraid" | "hostile" | "warm" | "wary";

export function moodOf(person: Person): Mood {
  if (person.grudge >= 40) return "hostile";
  if (person.fear >= 40) return "afraid";
  return person.trust >= 40 ? "warm" : "wary";
}

const greet: Readonly<Record<Mood, readonly string[]>> = {
  afraid: [
    "Please. Say what you want and go.",
    "I remember you. I remember all of it.",
    "Not again. Not here, not now.",
  ],
  hostile: [
    "I know your face, {house}. I know what you did.",
    "Walk on. There is nothing here for your kind.",
    "My blood keeps a ledger too, and your name is in it.",
  ],
  warm: [
    "{house}! Sit. The kettle is still warm.",
    "You came back. The road has been quiet without you.",
    "Good. I hoped it would be you at the door.",
  ],
  wary: [
    "Another face from the road. What is it you want?",
    "{role} work does not do itself. Speak quickly.",
    "Strangers bring news or trouble. Which are you?",
  ],
};

const needs: Readonly<Record<string, string>> = {
  coin: "Medicine costs more than {role} earns in a season.",
  food: "The children eat before I do, these days.",
  knowledge: "I would give a great deal to learn what you know.",
  safety: "Every night I hear horses on the ridge.",
};

const answers: Readonly<Record<Verb, readonly string[]>> = {
  bribe: [
    "I never saw you. I never saw anything.",
    "Coin talks. Tonight it says your name kindly.",
  ],
  observe: [],
  offer: [
    "You would do that, for me? Then I owe you.",
    "I will not forget this. Neither will my children.",
  ],
  protect: [
    "With you on the wall, I will sleep tonight.",
    "They saw you standing there. They will not come tonight.",
  ],
  sabotage: ["My life's work, burning. You will pay for this, {house}."],
  steal: ["Thief! I will remember your face!", "Stop them! A thief, a thief!"],
  teach: [
    "Again. Show me again, until my hands know it.",
    "Nobody ever took the time to show me. Thank you.",
  ],
  threaten: [
    "Take it. Take it and go.",
    "You think fear keeps. It only waits.",
  ],
  trade: [
    "Fair coin. Mind how you carry it up there.",
    "Done. Come back when the road has worn it out.",
  ],
};

const thoughts: Readonly<Record<Mood, string>> = {
  afraid:
    "Their hands are shaking; they want you gone more than they want anything.",
  hostile: "They are measuring you, and the grudge has a face now.",
  warm: "They trust you, and it shows in their shoulders.",
  wary: "They are deciding what you are worth.",
};

const pick = (
  world: World,
  person: Person,
  salt: number,
  list: readonly string[],
): string =>
  list[
    hash(world.seed, person.id, world.week, salt) % Math.max(1, list.length)
  ] ?? "";

function fill(world: World, person: Person, line: string): string {
  return line
    .replaceAll("{house}", world.house)
    .replaceAll("{role}", roleTitle[person.role]);
}

// What a person says after a deed (or before one, for `observe`).
export function speak(world: World, person: Person, verb: Verb): Speech {
  const mood = moodOf(person);
  const brave = has(person, trait.brave);
  let line: string;
  if (verb === "observe") {
    const need = person.need === "none" ? "" : ` ${needs[person.need] ?? ""}`;
    line = pick(world, person, 1, greet[mood]) + need;
  } else if (verb === "threaten" && brave)
    line = "Do your worst. I will remember every word of it.";
  else line = pick(world, person, 2 + verbs.indexOf(verb), answers[verb]);
  const thought = world.wanderer.composure >= 30 ? thoughts[mood] : "";
  return { spoken: fill(world, person, line).trim(), thought };
}

// What a bandit leader says at the gate, naming the wrong their blood remembers.
export function leaderSpeech(
  world: World,
  leader: Person,
  wrong: string,
  blades: number,
): Speech {
  const opener =
    wrong === ""
      ? "You do not even remember me."
      : `You remember this? ${wrong}`;
  return {
    spoken: `${opener} I have ${String(blades)} blades, and every one of them is paid with what you broke.`,
    thought:
      world.wanderer.composure >= 30
        ? "Under the anger, they are tired. Peace is still possible."
        : "",
  };
}
