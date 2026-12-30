// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { nudgeFor } from "../src/page/nudges.ts";
import { createSpeech, likesCalm } from "../src/page/speech.ts";
import { goalFor, questLine } from "../src/page/words.ts";
import { questAt, rentFirst } from "../src/quest.ts";
import { rentOf } from "../src/rules/lofts.ts";
import { spotNamed } from "../src/rules/places.ts";
import { nudgeLines } from "../src/script/nudges.ts";
import { started } from "./support/replay.ts";

describe("words coming out as they are said", () => {
  afterEach(() => vi.unstubAllGlobals());
  const box = () => {
    const into = document.createElement("p");
    return { into, speech: createSpeech(into) };
  };

  it("has the whole line there from the start, seen a letter at a time, its key drawn as one", () => {
    const { into, speech } = box();
    speech.begin("Walk up and [act] to pay.", "keys", false);
    expect(into.textContent).toBe("Walk up and press E to pay.");
    const key = into.querySelector("kbd");
    expect([key?.textContent, key?.style.visibility]).toEqual(["E", "hidden"]);
    expect(speech.step(0.1)).toBe(false);
    expect(into.querySelector("span > span")?.textContent).toBe("Wal");
    expect(speech.step(5)).toBe(true);
    expect(key?.style.visibility).toBe("");
    expect(into.textContent).toBe("Walk up and press E to pay.");
    speech.begin("Walk up and [act] to pay.", "xbox", false);
    expect(into.querySelector("kbd")?.textContent).toBe("A");
    // For a thumb there is no key to name; and what is not a thing to press is left out.
    speech.begin("[act] here[what].", "keys", true, true);
    expect(into.textContent).toBe("tap the button here.");
    expect([speech.step(0), speech.line()]).toEqual([
      true,
      "[act] here[what].",
    ]);
  });

  it("is all there at once for whoever asks for less movement", () => {
    expect(likesCalm()).toBe(false);
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    expect(likesCalm()).toBe(true);
  });
});

describe("the next step, and only the next", () => {
  const day = started(1, 7, 1);
  const place = (id: string) => {
    const spot = spotNamed(id);
    return { x: spot?.x ?? 0, z: spot?.z ?? 0 };
  };

  it("is the rent as soon as the shop has sold enough: home, the till, the landlord, the door, and then the day's story", () => {
    expect(rentFirst(day)).toBe(false);
    expect(nudgeFor(day)).toEqual({
      id: "speech",
      said: nudgeLines.first.replace("{rent}", "100"),
    });
    expect(nudgeFor({ ...day, tick: 1_000 }).said).toBe(questLine(day));
    const rich = { ...day, tick: 4_000, x: 18_000, z: 14_000 };
    expect(rentFirst(rich)).toBe(true);
    expect(nudgeFor(rich).said).toContain("sold 133 DUN");
    expect(questAt(rich)).toEqual(spotNamed("till-7"));
    const home = { ...rich, ...place("till-7") };
    expect(nudgeFor(home)).toEqual({ id: "till", said: nudgeLines.till });
    const paying = { ...home, pocket: rentOf(day), tillAt: 4_000 };
    expect(nudgeFor(paying).id).toBe("landlord");
    expect(questAt(paying)).toEqual(spotNamed("landlord-7"));
    const door = { ...paying, ...place("landlord-7") };
    expect(nudgeFor(door)).toEqual({ id: "pay", said: nudgeLines.pay });
    const paid = { ...door, done: ["rent-paid"] };
    expect(nudgeFor(paid).id).toBe("speech");
    expect(questAt(paid)).toEqual(spotNamed("frost"));
    // Locked out, or on a run, or on a trip back, there is something more pressing.
    for (const more of [{ done: ["evicted"] }, { dash: 2 }, { loop: 1 }])
      expect(rentFirst({ ...rich, ...more })).toBe(false);
  });

  it("is whatever is urgent, in the same words as the goal, and bed when the day is told", () => {
    const drained = { ...day, drain: 4 };
    expect(nudgeFor(drained).said).toBe(goalFor(drained));
    const told = {
      ...day,
      done: ["speech", "wallet-returned", "rent-paid"],
      paper: 1,
    };
    expect(nudgeFor(told).id).toBe("home");
  });
});
