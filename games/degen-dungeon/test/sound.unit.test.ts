// @vitest-environment jsdom
import { installFakeAudio } from "@frostbite/game-sdk/audio/fake";
import { defaultSound } from "@frostbite/game-sdk/audio/settings";
import { createPause } from "@frostbite/game-sdk/pause";
import { describe, expect, it, vi } from "vitest";

import { effects } from "../src/audio.ts";
import { tuneAt, tunes } from "../src/music.ts";
import { setUpGameSound } from "../src/page/sound-kit.ts";
import { babble, voiceKinds, voiceOf } from "../src/page/voices.ts";

describe("the music", () => {
  it("has nine tunes, three of each mood, each with notes in every voice", () => {
    expect(tunes).toHaveLength(9);
    for (const mood of ["fun", "soothing", "intense"])
      expect(tunes.filter((tune) => tune.mood === mood)).toHaveLength(3);
    expect(new Set(tunes.map(({ name }) => name)).size).toBe(9);
    for (const { track } of tunes) {
      expect(track.tempo).toBeGreaterThan(60);
      for (const voice of track.voices)
        expect(voice.notes.some((note) => note !== null)).toBe(true);
    }
    expect(tuneAt(99)).toBe(tunes[0]);
    // Soothing is slower than intense.
    const pace = (mood: string): number =>
      Math.max(
        ...tunes
          .filter((tune) => tune.mood === mood)
          .map(({ track }) => track.tempo),
      );
    expect(pace("soothing")).toBeLessThan(
      Math.min(
        ...tunes
          .filter((t) => t.mood === "intense")
          .map(({ track }) => track.tempo),
      ),
    );
  });
});

describe("the voices", () => {
  it("babble a syllable for about every four letters, the same line the same way, a question rising at its end", () => {
    const line = "Want to trade your coins for a moon rock today";
    const said = babble(line, "gruff");
    expect(said.length).toBe(Math.round(line.length / 4));
    expect(babble(line, "gruff")).toEqual(said);
    expect(babble("Hi", "posh")).toHaveLength(2);
    expect(babble("x".repeat(200), "posh")).toHaveLength(14);
    const asked = babble(`${line}?`, "robot");
    const last = asked.at(-1);
    if (last === undefined) throw new Error("no syllable");
    expect(last.to).toBeGreaterThan(last.from);
    const shout = babble("Watch out!", "robot").at(-1);
    expect(shout?.wave).toBe("square");
    // Syllables follow one another.
    expect(said.map(({ at }) => at)).toEqual(
      [...said.map(({ at }) => at)].sort((a, b) => a - b),
    );
    expect(voiceOf("The envoy")).toBe("alien");
    expect(voiceOf("Bit")).toBe("robot");
    expect(voiceKinds).toContain(voiceOf("Kiki"));
    expect(voiceOf("Kiki")).toBe(voiceOf("kiki"));
  });

  it("plays through the sound kit, with a picker of the nine tunes by mood that remembers the choice", async () => {
    const audio = installFakeAudio(window);
    const container = document.createElement("div");
    document.body.replaceChildren(container);
    const save = vi.fn();
    const sound = setUpGameSound({
      container,
      effects,
      pause: createPause(),
      save,
      track: () => 4,
    });
    const picker = document.querySelector<HTMLSelectElement>("#tune");
    expect(picker?.value).toBe("4");
    expect(
      [...(picker?.querySelectorAll("optgroup") ?? [])].map(
        ({ label }) => label,
      ),
    ).toEqual(["Fun", "Soothing", "Intense"]);
    expect(picker?.querySelectorAll("option")).toHaveLength(9);
    sound.apply({ ...defaultSound, volume: 0.85 }, 7);
    expect(picker?.value).toBe("7");
    sound.apply(defaultSound, 42);
    expect(picker?.value).toBe("0");
    const unlocked = document.createElement("button");
    document.body.append(unlocked);
    unlocked.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    await new Promise((done) => setTimeout(done, 20));
    sound.music(true);
    if (picker !== null) {
      picker.value = "6";
      picker.dispatchEvent(new Event("change"));
    }
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({ volume: expect.any(Number) }),
      6,
    );
    const before = audio.oscillators.length;
    sound.speak("The envoy", "Hello there, friend?");
    sound.sfx("catch");
    sound.music(false);
    expect(audio.oscillators.length).toBeGreaterThanOrEqual(before);
  });
});
