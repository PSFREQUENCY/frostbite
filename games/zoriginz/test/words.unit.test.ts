import { describe, expect, it } from "vitest";

import {
  nearestPeak,
  readIntent,
  toward,
  wordsOf,
} from "../src/agents/intent.ts";
import {
  archons,
  dateOf,
  goodTitle,
  kindTitle,
  roleTitle,
  workTitle,
} from "../src/agents/lexicon.ts";
import { good, lineOf, peakName, work } from "../src/agents/narrate.ts";
import { leaderSpeech, moodOf, speak } from "../src/agents/speech.ts";
import { peaks } from "../src/rules/chunks.ts";
import {
  goods,
  verbs,
  works,
  type Entry,
  type EntryKind,
  type World,
} from "../src/rules/types.ts";
import { away, begin, shaped } from "./support/worlds.ts";

const kinds: readonly EntryKind[] = [
  "age",
  "arrive",
  "bandit-rise",
  "base-camp",
  "birth",
  "bribe",
  "caught",
  "climb-fail",
  "death",
  "defection",
  "drove-out",
  "dug",
  "famine",
  "fire",
  "fled",
  "golden",
  "inherit-grudge",
  "lost",
  "mended",
  "need-met",
  "offer",
  "paid-off",
  "protect",
  "pupil-rise",
  "raid",
  "raised",
  "rebuilt",
  "relic",
  "robbed",
  "sabotage",
  "sheltered",
  "silence",
  "steal",
  "stranger",
  "succession",
  "summit",
  "teach",
  "threaten",
  "trade",
];
const entry = (kind: EntryKind, fields: Partial<Entry> = {}): Entry => ({
  cause: -1,
  id: 0,
  kind,
  place: "Wynbrook",
  size: 1,
  week: 60,
  what: "mill",
  who: "Lune",
  ...fields,
});
const intent = (text: string, world: World = begin()) =>
  readIntent(world, text);
const act = (verb: string, target: number, good = "") => ({
  act: { good, target, verb },
  kind: "act",
});

describe("the chronicle's words", () => {
  it("tell every kind of entry in a sentence, with nothing left unfilled", () => {
    const world = begin();
    for (const kind of kinds)
      for (const fields of [
        {},
        { what: "refused" },
        { what: "heirloom" },
        { what: "zzz", size: 9 },
      ]) {
        const line = lineOf(world, entry(kind, fields));
        expect(line, kind).toMatch(/^[A-Z].*[.!?]$/u);
        expect(line).not.toMatch(/undefined|NaN|\{|\}/u);
      }
    expect(lineOf(world, entry("fled", { place: "" }))).toBe(
      `${world.house} walked away from a standoff.`,
    );
    expect(
      lineOf(world, entry("age", { size: 1, what: "Age of Embers" })),
    ).toBe("The Archon of Will and Entropy woke, and the Age of Embers began.");
    expect(Object.keys(kindTitle).sort()).toEqual([...kinds].sort());
  });

  it("name works, goods, peaks and dates, and fall back for what they do not know", () => {
    expect(work("granary")).toBe(workTitle.granary);
    expect(work("nothing")).toBe("nothing");
    expect(good("rope")).toBe(goodTitle.rope);
    expect(good("nothing")).toBe("nothing");
    expect(peakName(0)).toBe("Obsidian Echoes");
    expect(peakName(5)).toBe("the mountain");
    expect(dateOf(0)).toBe("Year 1, Spring");
    expect(dateOf(52 * 3 + 40)).toBe("Year 4, Winter");
    expect(archons).toHaveLength(3);
    for (const verb of verbs) expect(verb.length).toBeGreaterThan(0);
    for (const one of works) expect(workTitle[one].length).toBeGreaterThan(0);
    for (const one of goods) expect(goodTitle[one].length).toBeGreaterThan(0);
    expect(roleTitle.elder).toBe("the elder");
  });
});

describe("what people say", () => {
  const world = begin();
  const wren = world.known[0]?.people[2];
  if (wren === undefined) throw new Error("no Wren");

  it("comes from their mood: hostile over a grudge, afraid, warm with trust, wary otherwise", () => {
    expect(moodOf({ ...wren, grudge: 40 })).toBe("hostile");
    expect(moodOf({ ...wren, fear: 40 })).toBe("afraid");
    expect(moodOf({ ...wren, trust: 40 })).toBe("warm");
    expect(moodOf(wren)).toBe("wary");
  });

  it("answers every deed, the same way for the same moment, and a composed wanderer reads a thought", () => {
    for (const verb of verbs) {
      const said = speak(world, wren, verb);
      expect(said.spoken, verb).toMatch(/[.!?]$/u);
      expect(said).toEqual(speak(world, wren, verb));
      expect(said.thought).toBe("");
    }
    const calm = shaped(world, (copy) => void (copy.wanderer.composure = 60));
    expect(speak(calm, wren, "observe").thought.length).toBeGreaterThan(0);
    const brave = { ...wren, traits: 0xffff };
    expect(speak(world, brave, "threaten").spoken).toBe(
      "Do your worst. I will remember every word of it.",
    );
    expect(
      speak(world, { ...wren, need: "food" }, "observe").spoken.length,
    ).toBeGreaterThan(speak(world, wren, "observe").spoken.length);
  });

  it("gives a bandit leader words at the gate, naming the wrong or not", () => {
    expect(leaderSpeech(world, wren, "", 3).spoken).toMatch(
      /^You do not even remember me\. I have 3 blades/u,
    );
    expect(leaderSpeech(world, wren, "A theft.", 1).spoken).toMatch(
      /^You remember this\? A theft\./u,
    );
    const calm = shaped(world, (copy) => void (copy.wanderer.composure = 60));
    expect(leaderSpeech(calm, wren, "", 1).thought).toContain(
      "Peace is still possible",
    );
  });
});

describe("an intent the player types", () => {
  it("becomes a deed on a person named, a role, a work, or the whole place", () => {
    expect(intent("teach Ansel")).toEqual(act("teach", 3));
    expect(intent("help the elder")).toEqual(act("offer", 0));
    expect(intent("burn the mill")).toEqual(act("sabotage", -1));
    expect(intent("guard the village")).toEqual(act("protect", -7));
    expect(intent("protect")).toEqual(act("protect", -7));
    expect(intent("look at Wynbrook")).toEqual(act("observe", -7));
    expect(intent("Lio")).toEqual(act("observe", 4));
  });

  it("finds the seller for a good, or says who to name", () => {
    expect(intent("buy bread")).toEqual(act("trade", 1, "provisions"));
    expect(intent("buy pitons")).toEqual(act("trade", 4, "pitons"));
    expect(intent("trade with Wren")).toEqual(act("trade", 2, "provisions"));
    expect(intent("buy a lantern")).toEqual({
      kind: "unknown",
      reason: "Name who to trade with, and for what.",
    });
    expect(intent("trade with Varo")).toEqual({
      kind: "unknown",
      reason: "Varo has nothing to sell.",
    });
    expect(intent("steal")).toEqual({
      kind: "unknown",
      reason: "Name who or what.",
    });
    expect(intent("hmm")).toEqual({
      kind: "unknown",
      reason: "The world waits for a clearer intent.",
    });
    expect(intent("  ")).toEqual({
      kind: "unknown",
      reason: "Say what you will do.",
    });
  });

  it("walks, waits, digs, climbs, seals and answers the Archon", () => {
    expect(intent("walk north")).toEqual({ dir: 0, kind: "travel" });
    expect(intent("go south-west")).toMatchObject({ kind: "travel" });
    // A peak with no way named is a journey to its foot.
    expect(intent("travel to the obsidian peak")).toEqual({
      kind: "journey",
      peak: 0,
    });
    expect(intent("head for the mountain")).toEqual({
      kind: "journey",
      peak: nearestPeak(begin()),
    });
    expect(intent("wait")).toEqual({ kind: "wait", span: "season" });
    expect(intent("rest a year")).toEqual({ kind: "wait", span: "year" });
    expect(intent("sleep a decade")).toEqual({ kind: "wait", span: "decade" });
    expect(intent("dig the tunnel")).toEqual({ kind: "dig" });
    expect(intent("climb")).toEqual({ dir: 1, kind: "climb" });
    expect(intent("go down")).not.toEqual({ dir: -1, kind: "climb" });
    const high = shaped(
      begin(),
      (copy) => void (copy.climb = { band: 2, peak: 0 }),
    );
    expect(intent("go down", high)).toEqual({ dir: -1, kind: "climb" });
    expect(intent("seal it")).toEqual({ kind: "seal" });
    expect(intent("end the chronicle")).toEqual({ kind: "seal" });
    const listening = shaped(begin(), (copy) => {
      copy.communion = { answers: [], archon: 0, asked: [-1, -1, -1] };
    });
    expect(intent("let it go", listening)).toEqual({
      answer: 2,
      kind: "commune",
    });
    expect(intent("let it burn", listening)).toEqual({
      answer: 1,
      kind: "commune",
    });
    expect(intent("give something up", listening)).toEqual({
      answer: 3,
      kind: "commune",
    });
    expect(intent("walk north", listening)).toEqual({
      kind: "unknown",
      reason: "The Archon waits: hold, burn, release, or offer.",
    });
  });

  it("reads words, not grammar, and points the way to any peak", () => {
    expect(wordsOf("Teach, ANSEL!")).toEqual(["teach", "ansel"]);
    const out = away(begin());
    expect(readIntent(out, "teach Ansel")).toEqual({
      kind: "unknown",
      reason: "Name who or what.",
    });
    for (const [index, base] of peaks(begin().seed).entries()) {
      const at = shaped(begin(), (copy) =>
        Object.assign(copy, { x: base.x, y: base.y }),
      );
      expect(nearestPeak(at)).toBe(index);
      expect(toward(at, index)).toBeGreaterThanOrEqual(0);
    }
  });
});
