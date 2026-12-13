import type { Verb } from "../rules/types.ts";

// Everything a key, a button or a pad can ask the page for, by name: the keys are mapped to these in `controls.ts`, and the director
// decides what each one does in the world as it stands.
export type Action =
  | "close"
  | "decade"
  | "deed1"
  | "deed2"
  | "deed3"
  | "deed4"
  | "deed5"
  | "deed6"
  | "deed7"
  | "deed8"
  | "deed9"
  | "down"
  | "east"
  | "dig"
  | "history"
  | "mountain"
  | "next"
  | "north"
  | "northEast"
  | "northWest"
  | "pause"
  | "previous"
  | "ring"
  | "season"
  | "seal"
  | "south"
  | "southEast"
  | "southWest"
  | "speak"
  | "start"
  | "up"
  | "west"
  | "year";

export const compass: Partial<Record<Action, number>> = {
  east: 2,
  north: 0,
  northEast: 1,
  northWest: 7,
  south: 4,
  southEast: 3,
  southWest: 5,
  west: 6,
};
export const deedKeys: readonly Verb[] = [
  "observe",
  "trade",
  "offer",
  "teach",
  "protect",
  "bribe",
  "threaten",
  "steal",
  "sabotage",
];
