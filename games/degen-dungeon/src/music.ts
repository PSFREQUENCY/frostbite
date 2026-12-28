import type { Track, Voice, Wave } from "@frostbite/game-sdk/audio/tracks";

import { track as nightCity } from "./audio.ts";

// Nine tunes to pick from on the sound panel, three of each mood: fun, soothing and intense. Each is a few short loops of notes made from
// a chord progression (MIDI numbers; null is a rest), so nothing here is a file. Names and tunes are a draft for the owner.
export type Mood = "fun" | "intense" | "soothing";
export interface Tune {
  readonly mood: Mood;
  readonly name: string;
  readonly track: Track;
}

type Chord = readonly [number, number, number];
const voice = (
  wave: Wave,
  gain: number,
  hold: number,
  notes: readonly (number | null)[],
): Voice => ({ gain, hold, notes, wave });
// A chord's notes up and down, `shift` octaves up, four steps a chord.
const arpeggio = (chords: readonly Chord[], shift = 1): (number | null)[] =>
  chords.flatMap(([a, b, c]) => [a, b, c, b].map((note) => note + 12 * shift));
// Each chord's three notes held together, one voice per note, eight steps a chord.
const spaced = (
  chords: readonly Chord[],
  index: 0 | 1 | 2,
): (number | null)[] =>
  chords.flatMap((chord) => [chord[index], ...Array<null>(7).fill(null)]);
// The roots, an octave down, on the beat (`every` steps apart).
const roots = (chords: readonly Chord[], every: number): (number | null)[] =>
  chords.flatMap(([root]) =>
    Array.from({ length: 8 }, (_, step) =>
      step % every === 0 ? root - 12 : null,
    ),
  );
// A beat of `length` steps: a hit (high, short) where `pattern` has an x.
const beat = (pattern: string, pitch: number): (number | null)[] =>
  [...pattern].map((mark) => (mark === "x" ? pitch : null));

const tune = (
  name: string,
  mood: Mood,
  tempo: number,
  chords: readonly Chord[],
  lead: Wave,
  drums: string,
): Tune => ({
  mood,
  name,
  track: {
    name: name.toLowerCase().replaceAll(" ", "-"),
    tempo,
    voices: [
      voice(
        "triangle",
        0.2,
        mood === "soothing" ? 3 : 0.9,
        roots(chords, mood === "intense" ? 1 : 2),
      ),
      voice("sine", mood === "soothing" ? 0.07 : 0.05, 7, spaced(chords, 0)),
      voice("sine", mood === "soothing" ? 0.06 : 0.04, 7, spaced(chords, 1)),
      voice(
        lead,
        mood === "soothing" ? 0.035 : 0.045,
        mood === "soothing" ? 1.6 : 0.45,
        arpeggio(chords, mood === "intense" ? 2 : 1),
      ),
      voice(
        "square",
        mood === "soothing" ? 0.012 : 0.022,
        0.08,
        beat(drums, 96),
      ),
    ],
  },
});

// Chords by their notes.
const C: Chord = [48, 52, 55];
const F: Chord = [53, 57, 60];
const G: Chord = [55, 59, 62];
const Am: Chord = [57, 60, 64];
const Dm: Chord = [50, 53, 57];
const Em: Chord = [52, 55, 59];
const Bb: Chord = [46, 50, 53];
const Eb: Chord = [51, 55, 58];
const Cm: Chord = [48, 51, 55];
const Fm: Chord = [53, 56, 60];
const Ab: Chord = [56, 60, 63];

export const tunes: readonly [Tune, ...Tune[]] = [
  { mood: "fun", name: "Night City", track: nightCity },
  tune("Moon Party", "fun", 124, [C, G, Am, F], "square", ".x.x.x.x"),
  tune("Arcade Hop", "fun", 136, [F, G, Em, Am], "square", "x.xx.x.x"),
  tune("Lo-fi Loft", "soothing", 78, [Dm, G, C, Am], "sine", "x...x..."),
  tune("Chill Floe", "soothing", 70, [F, C, G, Am], "triangle", "....x..."),
  tune(
    "Sunrise Pier",
    "soothing",
    84,
    [C, Em, F, G],
    "sine",
    "x.......x..x....",
  ),
  tune("Tux Chase", "intense", 152, [Am, F, G, Em], "sawtooth", "xxx.xxx."),
  tune("Boss Rush", "intense", 160, [Cm, Ab, Bb, Fm], "sawtooth", "x.xxx.xx"),
  tune("Rocket Fuel", "intense", 144, [Cm, Eb, Bb, Fm], "square", "xx.xxx.x"),
];

export const tuneAt = (index: number): Tune => tunes[index] ?? tunes[0];
