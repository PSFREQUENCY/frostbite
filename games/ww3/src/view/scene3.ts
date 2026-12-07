import type { MatchState } from "../rules/match/types.ts";

// The player walking a place (`src/world/walker.ts`): where, which way they face and the camera looks (yaws and ground angles), and
// whether they are moving.
export interface Stroll {
  readonly x: number;
  readonly z: number;
  readonly yaw: number;
  readonly look: number;
  readonly moving: boolean;
  // Sitting to meditate rather than standing or walking.
  readonly sitting?: boolean;
  // Riding the hoverboard.
  readonly board?: boolean;
}

// What the show can be asked to put on screen: nothing; the opening's flight over the town to the Fate Gate (from `started` seconds into
// the show); a wrestler on the select screen, at the Fate Gate, in their hometown, inside one of its stores, at home (walking, when
// `walker` is given), or dancing a lesson in the main ring; an entrance; or a match.
export type Scene3 =
  | { readonly kind: "empty" }
  | { readonly kind: "opening"; readonly started: number }
  | {
      readonly kind: "select";
      readonly fighter: number;
      readonly bling: number;
    }
  | {
      readonly kind: "gate";
      readonly fighter: number;
      readonly bling: number;
      readonly hover: number;
      readonly opened: number;
    }
  | {
      readonly kind: "town";
      readonly fighter: number;
      readonly bling: number;
      readonly home: number;
      readonly walker?: Stroll;
      // The fronts with a beacon over their doors.
      readonly lit?: readonly number[];
      // When the player arrived in town (seconds), for the flight down to their start pad.
      readonly arrived?: number;
    }
  | {
      readonly kind: "store";
      readonly fighter: number;
      readonly bling: number;
      readonly store: number;
      readonly walker?: Stroll;
    }
  | {
      readonly kind: "home";
      readonly fighter: number;
      readonly bling: number;
      readonly tier: number;
      readonly walker?: Stroll;
    }
  | {
      readonly kind: "studio";
      readonly fighter: number;
      readonly bling: number;
      readonly dance: number;
      readonly started: number;
    }
  | {
      readonly kind: "entrance";
      readonly fighter: number;
      readonly bling: number;
      readonly belts: number;
      readonly started: number;
    }
  | {
      readonly kind: "match";
      readonly match: MatchState;
      readonly blings: readonly number[];
      readonly dances: readonly number[];
      // A spar, wrestled in the Sparring Grounds' rings out in the town rather than in the arena.
      readonly outdoors?: boolean;
    };
