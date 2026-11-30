import {
  commonEffects,
  tone,
  type Effect,
} from "@frostbite/game-sdk/audio/effects";
import type { Track } from "@frostbite/game-sdk/audio/tracks";

import type { SceneModel } from "./screen/scene.ts";

// The procedural soundscape, as data the SDK plays with Web Audio: slow drones and motifs that follow where the wanderer is and how the
// place fares (a warm dorian tune in a thriving village, a low drone over a heartbeat where there is unrest, open fifths and wind on the
// road, a deep hum on the mountain, and each Archon's own chord at its summit), and short effects for what happens. Nothing is a file.
const rest = (count: number): null[] =>
  Array.from({ length: count }, () => null);

export const tracks = {
  "archon-ash": {
    name: "archon-ash",
    tempo: 56,
    voices: [
      { gain: 0.06, hold: 15, notes: [36, ...rest(15)], wave: "sawtooth" },
      {
        gain: 0.03,
        hold: 2,
        notes: [60, ...rest(3), 63, ...rest(3), 67, ...rest(7)],
        wave: "square",
      },
    ],
  },
  "archon-obsidian": {
    name: "archon-obsidian",
    tempo: 52,
    voices: [
      { gain: 0.15, hold: 15, notes: [40, ...rest(15)], wave: "sine" },
      {
        gain: 0.05,
        hold: 4,
        notes: [84, ...rest(3), 91, ...rest(3), 88, ...rest(7)],
        wave: "sine",
      },
    ],
  },
  "archon-verdant": {
    name: "archon-verdant",
    tempo: 60,
    voices: [
      {
        gain: 0.08,
        hold: 7,
        notes: [57, ...rest(7), 64, ...rest(7)],
        wave: "triangle",
      },
      {
        gain: 0.04,
        hold: 3,
        notes: [81, ...rest(2), 83, ...rest(2), 88, ...rest(9)],
        wave: "sine",
      },
    ],
  },
  climb: {
    name: "climb",
    tempo: 50,
    voices: [
      { gain: 0.2, hold: 15, notes: [38, ...rest(15)], wave: "sine" },
      {
        gain: 0.03,
        hold: 6,
        notes: [62, ...rest(7), 65, ...rest(7)],
        wave: "sine",
      },
    ],
  },
  living: {
    name: "living",
    tempo: 76,
    voices: [
      {
        gain: 0.18,
        hold: 3.5,
        notes: [50, ...rest(3), 57, ...rest(3), 55, ...rest(3), 53, ...rest(3)],
        wave: "triangle",
      },
      {
        gain: 0.06,
        hold: 1.5,
        notes: [
          74,
          null,
          76,
          77,
          null,
          76,
          74,
          null,
          72,
          null,
          74,
          null,
          69,
          ...rest(3),
        ],
        wave: "sine",
      },
    ],
  },
  uneasy: {
    name: "uneasy",
    tempo: 64,
    voices: [
      {
        gain: 0.05,
        hold: 7,
        notes: [45, ...rest(7), 46, ...rest(7)],
        wave: "sawtooth",
      },
      {
        gain: 0.25,
        hold: 0.5,
        notes: [33, null, 33, ...rest(13)],
        wave: "sine",
      },
    ],
  },
  wild: {
    name: "wild",
    tempo: 66,
    voices: [
      {
        gain: 0.12,
        hold: 7.5,
        notes: [50, ...rest(7), 57, ...rest(7)],
        wave: "triangle",
      },
      {
        gain: 0.04,
        hold: 3,
        notes: [69, ...rest(5), 74, ...rest(9)],
        wave: "sine",
      },
    ],
  },
} as const satisfies Record<string, Track>;

export type TrackName = keyof typeof tracks;

export const track: Track = tracks.living;

// The music for a scene: where the wanderer is, and how the place fares.
export function trackFor(model: SceneModel): Track {
  if (model.mode === "summit")
    return (
      [
        tracks["archon-obsidian"],
        tracks["archon-ash"],
        tracks["archon-verdant"],
      ][model.archon] ?? tracks.climb
    );
  if (model.mode === "mountain") return tracks.climb;
  if (model.mode === "wild") return tracks.wild;
  return model.troubled ? tracks.uneasy : tracks.living;
}

export const effects = {
  age: [
    tone("sine", 220, 220, 1.6, 0.35),
    tone("sine", 330, 330, 1.6, 0.3, 0.1),
    tone("sine", 440, 440, 1.8, 0.25, 0.2),
  ],
  bless: [
    tone("sine", 660, 880, 0.25, 0.3),
    tone("sine", 990, 1320, 0.3, 0.25, 0.12),
  ],
  coin: [
    tone("square", 1200, 1200, 0.05, 0.2),
    tone("square", 1600, 1600, 0.08, 0.2, 0.06),
  ],
  dark: [tone("sawtooth", 160, 70, 0.5, 0.35), tone("noise", 0, 0, 0.35, 0.18)],
  fail: commonEffects.lose,
  heartbeat: [
    tone("sine", 60, 50, 0.18, 0.6),
    tone("sine", 60, 50, 0.2, 0.5, 0.28),
  ],
  milestone: commonEffects.win,
  refuse: [tone("triangle", 300, 240, 0.12, 0.25)],
  start: commonEffects.start,
  step: [tone("noise", 0, 0, 0.12, 0.08)],
  summit: [
    tone("triangle", 392, 392, 1.2, 0.3),
    tone("triangle", 587, 587, 1.2, 0.25, 0.15),
    tone("triangle", 784, 784, 1.4, 0.2, 0.3),
  ],
  wheel: [tone("sine", 140, 420, 0.9, 0.3), tone("noise", 0, 0, 0.9, 0.06)],
  wind: [tone("noise", 0, 0, 2.2, 0.07)],
} as const satisfies Record<string, Effect>;

export type EffectName = keyof typeof effects;
