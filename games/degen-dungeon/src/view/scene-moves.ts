import type { SceneName } from "../script/scenes.ts";

// The moves of the camera in the story's scenes (`scenes.ts`), one for every shot (`script/scenes.ts` has their words). A shot is a move of
// the camera in the frame of whoever it is on (metres ahead of them, up, and to their right, where ahead of anyone but the hero and the
// thief is toward the hero), looking at a height on them (or a little ahead of them), through a lens. Where a wall or a person is in the
// way of a move, `framing.ts` finds the nearest one like it with a clear view.
export type On = "goal" | "hero" | "thief" | (string & {});
type At = readonly [ahead: number, up: number, right: number];
export interface Move {
  readonly fov: number;
  readonly from: At;
  // How high on them the camera looks, and how far ahead of them.
  readonly look: number;
  readonly past?: number;
  readonly on: On;
  readonly to: At;
}
const shot = (
  on: On,
  from: At,
  to: At,
  look: number,
  fov: number,
  past = 0,
): Move => ({ fov, from, look, on, past, to });
// A face, filling the frame, the camera creeping in; and two together, from the side.
const face = (on: On, side = 1): Move =>
  shot(on, [2.5, 1.65, 0.9 * side], [2.1, 1.6, 0.6 * side], 1.5, 32);
const pair = (on: On, side = 1): Move =>
  shot(on, [1.4, 1.7, 4 * side], [0.6, 1.5, 3.2 * side], 1.25, 36, 0.8);
const round = (on: On, side = 1): Move =>
  shot(on, [3.6, 1.2, 2.4 * side], [1, 2.6, 5.4 * side], 1.1, 42);
const low = (on: On): Move => shot(on, [5, 0.5, 1.6], [3.4, 0.6, 1.2], 1.1, 44);

export const moves: Readonly<Record<SceneName, readonly Move[]>> = {
  beach: [
    shot("hero", [-3, 1.8, 1], [-5, 2.6, 1.4], 1.4, 55, 14),
    face("hero"),
    shot("hero", [5, 1.4, 2], [15, 8, 6], 1.2, 50),
  ],
  // Whoever was waiting stands to the left of what it was about, the hero facing them: from beyond them, all of it in the frame.
  beat: [
    shot("goal", [1.5, 1.9, -5.2], [1.3, 1.7, -4.3], 1.1, 44, 1.2),
    face("hero", -1),
    round("hero"),
  ],
  "climb-in": [
    shot("hero", [-4.4, 1.9, 2.2], [-3.4, 1.8, 1.4], 1.3, 42),
    shot("hero", [3.4, 1.5, 1.2], [3.1, 1.5, 0.7], 1, 58),
  ],
  "dash-off": [
    low("hero"),
    shot("hero", [-2.4, 1.7, 0.7], [-3.4, 2.4, 1], 1.4, 55, 10),
  ],
  "dash-over": [low("hero"), round("hero", -1)],
  "gig-done": [pair("hero"), face("hero")],
  "gig-on": [pair("hero", -1), low("hero")],
  joined: [face("mate"), round("hero")],
  next: [shot("goal", [17, 11, 7], [8.5, 3.8, 3], 1.2, 48)],
  paper: [
    shot("hero", [2.1, 1.5, 0.8], [1.7, 1.45, 0.5], 1.2, 40),
    face("hero", -1),
  ],
  "purse-caught": [
    shot("thief", [4.6, 0.9, 1.3], [3.6, 1.1, 1.1], 1.2, 44),
    pair("hero"),
    round("hero"),
  ],
  "purse-returned": [face("rosa"), pair("rosa")],
  "ride-done": [low("hero"), round("hero")],
  "ride-on": [
    shot("hero", [4, 0.6, 2.6], [5.5, 0.8, 3.4], 1.4, 50),
    round("hero", -1),
  ],
  sleep: [
    shot("hero", [2.6, 1.5, 1.2], [3, 2, 1.6], 1, 44),
    shot("hero", [3, 2.2, 1.6], [4.4, 3.4, 2.4], 0.8, 50),
  ],
  snatch: [
    face("rosa"),
    shot("rosa", [3.4, 1.3, -2.6], [3, 1.2, -2.2], 1.2, 42),
    shot("thief", [5.2, 0.7, 1.4], [4, 0.9, 1.1], 1.1, 46),
    face("rosa", -1),
  ],
  // Up over the crowd to the steps; a face among them; the man himself, from below; in close as he speaks, and closer; the crowd again and
  // again as it sinks in; over his shoulder at all of them; and the hero's own face.
  speech: [
    shot("frost", [18.5, 5.4, 5], [11, 3, 2.6], 1.6, 44),
    shot("fan-0", [2.6, 1.6, 0.8], [2, 1.58, 0.5], 1.5, 30),
    shot("frost", [4.4, 0.7, 1.4], [3.4, 0.9, 0.9], 1.45, 40),
    shot("frost", [2, 1.62, 0.75], [1.6, 1.6, 0.5], 1.56, 30),
    shot("fan-1", [2.4, 1.5, -1], [2.1, 1.55, -0.5], 1.5, 30),
    shot("frost", [-2.3, 2.5, 1.1], [-2.7, 2.7, -0.6], 1.5, 54, 12),
    shot("frost", [1.25, 1.62, -0.5], [1.02, 1.61, -0.34], 1.58, 24),
    shot("fan-2", [2.2, 1.55, 0.7], [1.9, 1.55, 0.35], 1.5, 30),
    face("hero"),
  ],
  "speech-done": [
    shot("frost", [-2.6, 3.4, 1.6], [-3.4, 5.2, -1.4], 1.2, 55, 14),
    shot("fan-1", [2.8, 1.5, 1.2], [2.3, 1.5, 0.6], 1.4, 34),
    face("frost", -1),
    shot("wallet", [3, 1.4, 1], [1.7, 0.7, 0.5], 0.05, 40),
  ],
  trade: [face("hero"), round("hero", -1)],
  tunnel: [
    low("hero"),
    shot("hero", [2.6, 1.5, 0.8], [3.4, 1.7, 1], 1.4, 50, -6),
    shot("hero", [-3, 1.8, 0.8], [-4, 2, 0.4], 1.4, 58, 12),
  ],
  "wallet-found": [
    shot("hero", [2.2, 1.1, 0.9], [1.8, 1.25, 0.6], 1.2, 40),
    face("hero", -1),
  ],
  "wallet-returned": [face("pearl"), face("pearl", -1)],
};

// While Frost gives his speech and the hero listens: round and round, him, them, him. Each lasts so many seconds.
export const speaking: readonly (readonly [seconds: number, move: Move])[] = [
  [3.6, shot("frost", [1.9, 1.6, 0.6], [1.6, 1.6, 0.4], 1.52, 32)],
  [2.4, shot("fan-1", [2.3, 1.55, 0.7], [2, 1.55, 0.4], 1.46, 30)],
  [3, shot("frost", [4.2, 0.8, -1.3], [3.4, 1, -0.9], 1.4, 38)],
  [2.4, shot("fan-0", [2.3, 1.55, -0.7], [2, 1.55, -0.4], 1.46, 30)],
  [3.2, shot("frost", [-2.3, 2.5, 1], [-2.6, 2.7, 0], 1.5, 54, 12)],
  [3.4, shot("frost", [1.2, 1.62, -0.45], [1, 1.61, -0.3], 1.54, 25)],
  [2.4, shot("fan-2", [2.3, 1.55, 0.7], [2, 1.55, 0.4], 1.46, 30)],
  [2.4, face("hero", -1)],
];
