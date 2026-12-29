import type { Effect } from "@frostbite/game-sdk/audio/effects";
import type { SoundSettings } from "@frostbite/game-sdk/audio/settings";
import { setUpSound } from "@frostbite/game-sdk/audio/setup";
import type { Pause } from "@frostbite/game-sdk/pause";

import { tuneAt, tunes } from "../music.ts";
import { tuneWords } from "../script/tunes.ts";
import { babble, voiceOf } from "./voices.ts";

// The game's sound: the SDK's panel (on and off, volume, music and effects), and under it a picker of the nine tunes, grouped by mood,
// which plays the one chosen at once when the music is on and is remembered with the rest. People's lines are spoken in babble.
export interface GameSoundKit<Name extends string> {
  readonly apply: (saved: unknown, tune: number) => void;
  readonly music: (playing: boolean) => void;
  readonly sfx: (name: Name) => void;
  readonly speak: (speaker: string, said: string) => void;
}

export function setUpGameSound<Name extends string>(options: {
  readonly container: HTMLElement;
  readonly effects: Readonly<Record<Name, Effect>>;
  readonly pause: Pause;
  readonly save: (settings: SoundSettings, tune: number) => void;
  readonly track: () => number;
}): GameSoundKit<Name> {
  let chosen = options.track();
  let playing = false;
  let settings: SoundSettings | null = null;
  const game = setUpSound({
    ...options,
    save: (changed) => {
      settings = changed;
      options.save(changed, chosen);
    },
    track: tuneAt(chosen).track,
  });
  const page = options.container.ownerDocument;
  const label = page.createElement("label");
  label.className = "tunes";
  label.textContent = tuneWords.label;
  const picker = page.createElement("select");
  picker.id = "tune";
  for (const mood of ["fun", "soothing", "intense"] as const) {
    const group = page.createElement("optgroup");
    group.label = tuneWords.moods[mood];
    tunes.forEach((each, index) => {
      if (each.mood !== mood) return;
      const option = page.createElement("option");
      option.value = String(index);
      option.textContent = each.name;
      group.append(option);
    });
    picker.append(group);
  }
  picker.value = String(chosen);
  label.append(picker);
  options.container.after(label);
  const play = (): void => {
    if (playing) game.sound.playMusic(tuneAt(chosen).track);
    else game.sound.stopMusic();
  };
  picker.addEventListener("change", () => {
    chosen = Number(picker.value);
    play();
    options.save(settings ?? game.sound.state().settings, chosen);
  });
  return {
    apply(saved, tune) {
      game.apply(saved);
      chosen = tuneAt(tune) === tunes[tune] ? tune : 0;
      picker.value = String(chosen);
    },
    music(on) {
      playing = on;
      play();
    },
    sfx: game.sfx,
    speak: (speaker, said) => game.play(babble(said, voiceOf(speaker))),
  };
}
