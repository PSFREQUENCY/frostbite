import { describe, expect, it } from "vitest";

import {
  archonSystemPrompt,
  archonTurnPrompt,
  localArchon,
  parseArchonReply,
} from "../src/agents/archonAgent.ts";
import {
  chroniclerPrompt,
  eraEntries,
  localChronicle,
  parseChronicle,
} from "../src/agents/chronicler.ts";
import {
  npcSystemPrompt,
  npcTurnPrompt,
  parseNpcReply,
  traitsOf,
} from "../src/agents/npcAgent.ts";
import { localVoice, modelVoice } from "../src/agents/voice.ts";
import type { World } from "../src/rules/types.ts";
import { play } from "./support/bots.ts";
import { begin, shaped, testSeed } from "./support/worlds.ts";

// A chronicle with something in its ledger, and the moment its wanderer stands before an Archon.
const lived = play(testSeed, "rogue", 60).world;
const before = (
  world: World,
  round = 0,
  about = world.ledger.at(-1)?.id,
): World =>
  shaped(world, (copy) => {
    copy.communion = {
      answers: [0, 0].slice(0, round),
      archon: 1,
      asked: [about ?? -1, -1, -1],
    };
  });
const person = (world: World) => {
  const one = world.known[0]?.people[2];
  if (one === undefined) throw new Error("nobody");
  return one;
};

describe("the Archon's words", () => {
  it("has a system prompt for each Archon that keeps the model to the ledger and to four stances", () => {
    for (const archon of [0, 1, 2, 9]) {
      const prompt = archonSystemPrompt(archon);
      expect(prompt).toContain("Never invent a deed");
      expect(prompt).toContain(
        '"stance": "hold" | "burn" | "release" | "offer" | "unclear"',
      );
      expect(prompt).toContain("Family friendly");
    }
    expect(archonSystemPrompt(2)).toContain("Verdant Whisper");
  });

  it("writes each round's turn from the ledger, quoting what the wanderer said", () => {
    expect(archonTurnPrompt(lived, "hello")).toBe("");
    const first = archonTurnPrompt(before(lived), '  I "kept" it  ');
    expect(first).toContain("ROUND 1 of 3: their heaviest deed.");
    expect(first).toContain('WANDERER SAYS: "I \\"kept\\" it"');
    const last = archonTurnPrompt(before(lived, 2), "");
    expect(last).toContain("ROUND 3 of 3");
    expect(last).toContain("AGES THE RULES MAY SET");
    expect(last).toContain("WANDERER SAYS: (nothing yet; ask your question)");
    expect(archonTurnPrompt(before(begin(), 0, -1), "x")).toContain(
      "ASKED ABOUT: nothing; the ledger is empty here",
    );
  });

  it("reads only a reply of exactly an utterance and a known stance", () => {
    expect(
      parseArchonReply('{"utterance": " Burn. ", "stance": "burn"}'),
    ).toEqual({
      stance: "burn",
      utterance: "Burn.",
    });
    expect(
      parseArchonReply('{"utterance": "Hm.", "stance": "unclear"}'),
    ).toEqual({
      stance: null,
      utterance: "Hm.",
    });
    for (const bad of [
      "not json",
      "[1]",
      "null",
      '{"utterance": "Hm."}',
      '{"utterance": "Hm.", "stance": "burn", "extra": 1}',
      '{"utterance": "", "stance": "burn"}',
      `{"utterance": "${"a".repeat(281)}", "stance": "burn"}`,
      '{"utterance": "Hm.", "stance": "dance"}',
      '{"utterance": 3, "stance": "burn"}',
      '{"stance": "burn", "words": "Hm."}',
    ])
      expect(parseArchonReply(bad), bad).toBeNull();
  });

  it("speaks locally from the ledger, with four sigils to touch", () => {
    expect(localArchon(lived)).toEqual({ sigils: [], utterance: "" });
    const asked = localArchon(before(lived));
    expect(asked.sigils).toHaveLength(4);
    expect(asked.utterance).toMatch(/What is it to you now\?$/u);
    expect(localArchon(before(begin(), 0, -1)).utterance).toContain(
      "empty ledger",
    );
    const wish = localArchon(before(lived, 2));
    expect(wish.utterance).toContain(lived.wanderer.name);
    expect(wish.sigils[1]?.label).toBe("Burn: Let it burn and be new.");
  });
});

describe("the people's words", () => {
  it("prompts a model with who the person is and only what the ledger says of them", () => {
    const one = person(lived);
    expect(traitsOf(one).length).toBeGreaterThan(0);
    const system = npcSystemPrompt(lived, one);
    expect(system).toContain(`You are ${one.name}`);
    expect(system).toContain('"proposedIntent"');
    const turn = npcTurnPrompt(lived, one, " Can I help? ");
    expect(turn).toContain('WANDERER SAYS: "Can I help?"');
    expect(turn).toContain("ECONOMY: food");
    const stranger = { ...one, name: "Nobody" };
    expect(npcTurnPrompt(lived, stranger, "")).toContain("ECONOMY: unknown.");
    expect(npcTurnPrompt(begin(), person(begin()), "")).toContain(
      "- (nothing yet)",
    );
  });

  it("reads only a reply with words, a thought and a deed or none", () => {
    const reply = (intent: string) =>
      `{"spokenDialogue": " Welcome. ", "internalThought": "Hope.", "proposedIntent": ${intent}}`;
    expect(parseNpcReply(reply("null"))).toEqual({
      intent: null,
      spoken: "Welcome.",
      thought: "Hope.",
    });
    expect(
      parseNpcReply(reply('{"verb": "trade", "good": "rope"}'))?.intent,
    ).toEqual({ good: "rope", verb: "trade" });
    expect(parseNpcReply(reply('{"verb": "teach"}'))?.intent).toEqual({
      good: "",
      verb: "teach",
    });
    for (const bad of [
      "{",
      "[]",
      '"words"',
      reply('{"verb": "dance"}'),
      reply('{"verb": "trade", "good": 3}'),
      reply('{"verb": "trade", "good": "", "x": 1}'),
      reply("[1]"),
      reply("3"),
      '{"spokenDialogue": "", "internalThought": "Hope.", "proposedIntent": null}',
      '{"spokenDialogue": "Hi.", "internalThought": "Hope."}',
    ])
      expect(parseNpcReply(bad), bad).toBeNull();
  });
});

describe("the Chronicler", () => {
  it("tells the heaviest things of an era in order, under a title", () => {
    const era = eraEntries(lived, -1, 3);
    expect(era.length).toBeLessThanOrEqual(3);
    expect(era.map((entry) => entry.id)).toEqual(
      [...era.map((entry) => entry.id)].sort((a, b) => a - b),
    );
    const told = localChronicle(lived, -1);
    expect(told.title).toMatch(/^A (decade|year|season) turns: Year \d+, /u);
    expect(localChronicle(begin(), 0).lines).toEqual([
      "The seasons pass quietly, and the world keeps its counsel.",
    ]);
    const aged = shaped(lived, (copy) => void (copy.directives = [1, 0, 2]));
    expect(localChronicle(aged, -1).title).toContain(
      "in the Age of Oaths and the Age of Mutation",
    );
    expect(chroniclerPrompt(lived, -1)).toContain("FACTS:");
  });

  it("reads only a titled reply of one to four lines", () => {
    expect(parseChronicle('{"title": " T ", "lines": [" a "]}')).toEqual({
      lines: ["a"],
      title: "T",
    });
    for (const bad of [
      "x",
      "[]",
      '{"title": "", "lines": ["a"]}',
      '{"title": "T", "lines": []}',
      '{"title": "T", "lines": ["a", "b", "c", "d", "e"]}',
      '{"title": "T", "lines": [3]}',
      '{"title": "T"}',
    ])
      expect(parseChronicle(bad), bad).toBeNull();
  });
});

describe("the voices", () => {
  const archonWorld = before(lived);
  it("speak locally without anything else", async () => {
    expect((await localVoice.archon(archonWorld, "")).stance).toBeNull();
    expect(
      (await localVoice.chronicle(lived, -1)).lines.length,
    ).toBeGreaterThan(0);
    expect(
      (await localVoice.person(lived, person(lived), "observe", "")).spoken
        .length,
    ).toBeGreaterThan(0);
  });

  it("speak through a model where its reply parses, and locally where it fails or does not", async () => {
    const asked: string[] = [];
    const good = modelVoice(async (request) => {
      asked.push(request.system.slice(0, 10));
      if (request.user.startsWith("ROUND"))
        return '{"utterance": "Let go.", "stance": "release"}';
      if (request.user.startsWith("You are the Chronicler"))
        return '{"title": "T", "lines": ["a"]}';
      return '{"spokenDialogue": "Hi.", "internalThought": "Hm.", "proposedIntent": null}';
    });
    expect(await good.archon(archonWorld, "let it go")).toMatchObject({
      stance: 2,
      utterance: "Let go.",
    });
    expect(await good.chronicle(lived, -1)).toEqual({
      lines: ["a"],
      title: "T",
    });
    expect(await good.person(lived, person(lived), "observe", "hi")).toEqual({
      spoken: "Hi.",
      thought: "Hm.",
    });
    expect((await good.archon(lived, "")).utterance).toBe("");
    const unclear = modelVoice(
      async () => '{"utterance": "Hm.", "stance": "unclear"}',
    );
    expect((await unclear.archon(archonWorld, "?")).stance).toBeNull();
    const broken = modelVoice(() => Promise.reject(new Error("down")));
    expect((await broken.archon(archonWorld, "")).utterance).toBe(
      localArchon(archonWorld).utterance,
    );
    expect(await broken.chronicle(lived, -1)).toEqual(
      localChronicle(lived, -1),
    );
    const garbled = modelVoice(async () => "garbled");
    expect(
      (await garbled.person(lived, person(lived), "trade", "")).spoken.length,
    ).toBeGreaterThan(0);
    expect((await garbled.archon(archonWorld, "")).stance).toBeNull();
    expect(asked.length).toBe(3);
  });
});
