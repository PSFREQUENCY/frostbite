// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { lineOf } from "../src/agents/narrate.ts";
import { localVoice } from "../src/agents/voice.ts";
import { element } from "../src/page/elements.ts";
import { narrate, openingLine, refusalLine } from "../src/page/narrator.ts";
import { pageParts } from "../src/page/parts.ts";
import { rootsOf, threadsOf } from "../src/page/tapestry.ts";
import { peaks } from "../src/rules/chunks.ts";
import { legacyParts } from "../src/rules/score.ts";
import type { Entry, EntryKind, World } from "../src/rules/types.ts";
import { play } from "./support/bots.ts";
import { byId, loadPage } from "./support/dom.ts";
import { away, begin, deed, go, shaped, testSeed } from "./support/worlds.ts";

beforeEach(loadPage);
const news = (kind: EntryKind, fields: Partial<Entry> = {}): Entry => ({
  cause: -1,
  id: 900,
  kind,
  place: "Wynbrook",
  size: 2,
  week: 13,
  what: "mill",
  who: "Lune",
  ...fields,
});

describe("the page's parts", () => {
  it("are found by id and tag, and a missing one fails loudly", () => {
    expect(element("screen", "canvas")).toBeInstanceOf(HTMLCanvasElement);
    expect(() => element("screen", "div")).toThrow("Missing #screen");
    expect(() => element("nowhere", "div")).toThrow("Missing #nowhere");
  });

  it("show the readouts, the earned list and which buttons a chronicle needs", () => {
    const parts = pageParts();
    parts.read(3, 120, 400, 37);
    expect(
      ["year", "score", "best", "purse"].map(
        (id) => byId(id, HTMLElement).textContent,
      ),
    ).toEqual(["3", "120", "400", "37"]);
    parts.listEarned(
      ["first-deed", "dug-x"],
      new Map([["first-deed", "First Deed"]]),
    );
    expect(
      [...byId("earned", HTMLUListElement).children].map(
        (item) => item.textContent,
      ),
    ).toEqual(["First Deed", "dug-x"]);
    parts.setRunning(true);
    expect(parts.buttons.start.hidden).toBe(true);
    expect(parts.buttons.dig.disabled).toBe(false);
    expect(parts.intent.disabled).toBe(false);
    parts.setRunning(false);
    expect(parts.buttons.seal.disabled).toBe(true);
  });

  it("hand over a typed intent on Enter, clear the line, and leave it on Escape", () => {
    const parts = pageParts();
    const heard = vi.fn();
    parts.onIntent(heard);
    parts.intent.value = "teach Ansel";
    parts.intent.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
    expect(heard).not.toHaveBeenCalled();
    parts.intent.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    expect(heard).toHaveBeenCalledWith("teach Ansel");
    expect(parts.intent.value).toBe("");
    parts.intent.focus();
    parts.intent.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.activeElement).not.toBe(parts.intent);
  });

  it("say when the chronicle is paused, and give the note back after", () => {
    const parts = pageParts();
    parts.note.textContent = "Type an intent.";
    parts.paused(true);
    expect(parts.buttons.pause.textContent).not.toBe("Pause");
    expect(parts.note.textContent).not.toBe("Type an intent.");
    parts.paused(false);
    expect(parts.note.textContent).toBe("Type an intent.");
  });

  it("speak through the overlay: the narrator, a speaker with a thought, an era, and nothing", () => {
    const { overlay } = pageParts();
    const box = byId("voice", HTMLDivElement);
    overlay.narrate("Quiet.");
    expect(box.hidden).toBe(false);
    expect(box.classList.contains("narrator")).toBe(true);
    overlay.say("Wren", "Welcome.", "Hope.");
    expect(byId("speaker", HTMLElement).textContent).toBe("Wren");
    expect(byId("thought", HTMLElement).textContent).toBe("Hope.");
    overlay.era({ lines: ["One.", "Two."], title: "A year turns" });
    expect(byId("era", HTMLElement).hidden).toBe(false);
    expect(byId("era-lines", HTMLOListElement).children).toHaveLength(2);
    overlay.clear();
    expect(box.hidden).toBe(true);
    expect(byId("era", HTMLElement).hidden).toBe(true);
  });

  it("open the Living Tapestry: threads of cause and effect, and what the legacy is made of", () => {
    const parts = pageParts();
    const lived = play(testSeed, "rogue").world;
    expect(parts.tapestry.open()).toBe(false);
    parts.tapestry.show(lived);
    expect(parts.tapestry.open()).toBe(true);
    const threads = byId("threads", HTMLDivElement);
    expect(threadsOf(lived)).toHaveLength(40);
    expect(threads.querySelectorAll(":scope > ol > li")).toHaveLength(40);
    expect(threads.querySelector("li.echo")).not.toBeNull();
    const totals = [...byId("totals", HTMLUListElement).children].map(
      (item) => item.textContent,
    );
    const tunnels = legacyParts(lived).tunnels;
    expect(tunnels).toBeGreaterThan(8 * 8);
    expect(totals).toContain(`Tunnel and shelter: ${String(tunnels)}`);
    byId("tapestry-close", HTMLButtonElement).click();
    expect(parts.tapestry.open()).toBe(false);
    expect(rootsOf(begin()).map((entry) => entry.kind)).toEqual(["arrive"]);
    const told = threadsOf(lived, 3).map((entry) => entry.id);
    expect(told).toEqual([...told].sort((a, b) => a - b));
  });
});

describe("the narrator", () => {
  const said = async (
    choice: Parameters<typeof narrate>[2],
    before: World,
    after: World,
    told: readonly Entry[] = [],
  ) => {
    loadPage();
    const { overlay } = pageParts();
    await narrate(localVoice, overlay, choice, before, after, told);
    return {
      era: byId("era", HTMLElement).hidden
        ? ""
        : byId("era-title", HTMLElement).textContent,
      say: byId("say", HTMLElement).textContent,
      speaker: byId("speaker", HTMLElement).textContent,
    };
  };
  const world = begin();

  it("opens a chronicle and words a refusal", () => {
    expect(openingLine(world)).toMatch(
      /^Year 1, Spring\. .+ walks into Wynbrook\./u,
    );
    expect(openingLine(away(world))).toContain("walks into the world");
    expect(refusalLine("you have too little coin")).toBe(
      "You have too little coin.",
    );
    expect(refusalLine("")).toBe(".");
  });

  it("lets the leader at the gate speak first, then the Archon, then the Chronicler at the wheel", async () => {
    const set = shaped(world, (copy) => {
      const lio = copy.known[0]?.people[4];
      if (lio !== undefined)
        Object.assign(lio, {
          chest: 40,
          grudge: 80,
          lastStandoff: -999,
          leader: true,
          wrongedBy: 0,
        });
    });
    const gate = go(set, "wait", { span: "season" });
    expect(
      (await said({ kind: "wait", span: "season" }, set, gate)).speaker,
    ).toBe("Lio");
    const listening = shaped(world, (copy) => {
      copy.communion = { answers: [], archon: 2, asked: [-1, -1, -1] };
    });
    expect(
      (await said({ answer: 0, kind: "commune" }, world, listening)).speaker,
    ).toBe("The Archon of Emptiness and Flux");
    expect(
      (
        await said(
          { kind: "wait", span: "year" },
          world,
          go(world, "wait", { span: "year" }),
        )
      ).era,
    ).toMatch(/^A year turns/u);
  });

  it("gives the person dealt with their say, unless the line has passed to an heir", async () => {
    const offered = go(world, "act", deed("offer", 2));
    expect(
      (
        await said(
          { good: "", kind: "act", target: 2, verb: "offer" },
          world,
          offered,
        )
      ).speaker,
    ).toBe("Wren");
    const passed = await said(
      { good: "", kind: "act", target: 2, verb: "offer" },
      world,
      offered,
      [news("succession", { who: "Ash" })],
    );
    expect(passed.speaker).toBe("");
    expect(passed.say).toBe(
      lineOf(offered, news("succession", { who: "Ash" })),
    );
  });

  it("tells the heaviest thing that happened, or where the wanderer has come to", async () => {
    const raid = await said({ dir: 0, kind: "travel" }, world, world, [
      news("protect"),
      news("raid", { who: "" }),
    ]);
    expect(raid.say).toBe("Bandits raided Wynbrook.");
    expect(
      (
        await said({ dir: 0, kind: "travel" }, world, world, [
          news("raid"),
          news("age", { size: 0, what: "Age of Oaths" }),
        ])
      ).say,
    ).toContain("Age of Oaths");
    expect(
      (
        await said({ dir: 0, kind: "travel" }, world, world, [
          news("base-camp", { what: "Solar Ash" }),
        ])
      ).say,
    ).toContain("Solar Ash");
    for (const [prosperity, mood] of [
      [80, "lanterns in the windows"],
      [40, "a wary quiet"],
      [10, "ash on the wind"],
    ] as const) {
      const place = shaped(world, (copy) => {
        const one = copy.known[0];
        if (one !== undefined) one.prosperity = prosperity;
      });
      expect(
        (await said({ dir: 0, kind: "travel" }, world, place, [news("arrive")]))
          .say,
      ).toContain(mood);
    }
    const high = shaped(world, (copy) =>
      Object.assign(copy, { climb: { band: 2, peak: 0 }, x: 40, y: 40 }),
    );
    expect((await said({ dir: 1, kind: "climb" }, world, high)).say).toMatch(
      / of Obsidian Echoes\.$/u,
    );
    expect(
      (await said({ dir: 0, kind: "travel" }, world, away(world))).say,
    ).toMatch(/^The open road, /u);
    // A journey says how long the road was; a peak's foot says how to climb.
    const there = shaped(world, (copy) =>
      Object.assign(copy, peaks(testSeed)[0] ?? {}),
    );
    expect(
      (await said({ kind: "journey", peak: 0 }, world, there)).say,
    ).toMatch(/on the road\. The foot of the Peak of Obsidian Echoes/u);
    expect((await said({ dir: 0, kind: "travel" }, world, there)).say).toMatch(
      /Climb with R, or type climb\.$/u,
    );
    expect(
      (
        await said(
          { good: "", kind: "act", target: -7, verb: "protect" },
          world,
          go(world, "act", deed("protect", -7)),
        )
      ).say.length,
    ).toBeGreaterThan(0);
  });
});
