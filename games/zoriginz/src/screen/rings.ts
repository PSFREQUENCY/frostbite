import { nearestPeak } from "../agents/intent.ts";
import { stanceTitle, verbTitle } from "../agents/lexicon.ts";
import { placeTarget } from "../rules/acts.ts";
import { peakAt } from "../rules/chunks.ts";
import { bandsPerPeak, type Span } from "../rules/constants.ts";
import { sells } from "../rules/people.ts";
import { here } from "../rules/settlements.ts";
import type { Good, Verb, World } from "../rules/types.ts";
import { sceneHeight, sceneWidth } from "./scene.ts";

// The rings: how a hand plays without menus. Touch a person or a work and a ring of deeds opens around it; touch the ground and a ring of
// directions opens around the wanderer (with Climb at a peak's foot, and the journey to the nearest peak elsewhere); touch the sky and the
// Time Wheel opens (season, year, decade, the tapestry, and sealing the chronicle). A ring is plain data, so the painter draws it and a tap
// is read against the same places.
export type Choice =
  | {
      readonly kind: "act";
      readonly good: Good | "";
      readonly target: number;
      readonly verb: Verb;
    }
  | { readonly kind: "climb"; readonly dir: 1 | -1 }
  | { readonly kind: "commune"; readonly answer: number }
  | { readonly kind: "dig" }
  | { readonly kind: "goods"; readonly target: number }
  | { readonly kind: "history" }
  // A journey to a peak's foot: many stretches as one choice (see page/journey.ts).
  | { readonly kind: "journey"; readonly peak: number }
  | { readonly kind: "seal" }
  | { readonly kind: "travel"; readonly dir: number }
  | { readonly kind: "wait"; readonly span: Span };

export interface RingOption {
  readonly choice: Choice;
  readonly label: string;
}

export interface Ring {
  readonly options: readonly RingOption[];
  readonly title: string;
  readonly x: number;
  readonly y: number;
}

export const ringRadius = 170;
export const optionRadius = 56;

const personDeeds: readonly Verb[] = [
  "observe",
  "trade",
  "offer",
  "teach",
  "protect",
  "bribe",
  "threaten",
  "steal",
];
const workDeeds: readonly Verb[] = ["observe", "steal", "sabotage"];
const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

const at = (
  x: number,
  y: number,
): { readonly x: number; readonly y: number } => ({
  x: Math.min(
    sceneWidth - ringRadius - optionRadius,
    Math.max(ringRadius + optionRadius, x),
  ),
  y: Math.min(
    sceneHeight - ringRadius - optionRadius,
    Math.max(ringRadius + optionRadius, y),
  ),
});

export function deedRing(
  target: number,
  title: string,
  x: number,
  y: number,
): Ring {
  const verbs =
    target >= 0
      ? personDeeds
      : target === placeTarget
        ? (["observe", "protect"] as const)
        : workDeeds;
  const options = verbs.map((verb) => ({
    choice:
      verb === "trade"
        ? ({ kind: "goods", target } as const)
        : ({ good: "", kind: "act", target, verb } as const),
    label: verbTitle[verb],
  }));
  return { options, title, ...at(x, y) };
}

export function goodsRing(
  world: World,
  target: number,
  x: number,
  y: number,
): Ring | null {
  const seller = here(world)?.people.find((one) => one.id === target);
  const wares = seller === undefined ? [] : (sells[seller.role] ?? []);
  if (seller === undefined || wares.length === 0) return null;
  const options = wares.map((good) => ({
    choice: { good, kind: "act", target, verb: "trade" } as const,
    label: good,
  }));
  return { options, title: `Trade with ${seller.name}`, ...at(x, y) };
}

export function walkRing(world: World, x: number, y: number): Ring {
  if (world.climb.band > 0)
    return {
      options: [
        ...(world.climb.band < bandsPerPeak
          ? [{ choice: { dir: 1, kind: "climb" } as const, label: "Up" }]
          : []),
        { choice: { dir: -1, kind: "climb" }, label: "Down" },
      ],
      title: "The climb",
      ...at(x, y),
    };
  const options: RingOption[] = compass.map((label, dir) => ({
    choice: { dir, kind: "travel" },
    label,
  }));
  if (peakAt(world.seed, world.x, world.y) >= 0)
    options.push({ choice: { dir: 1, kind: "climb" }, label: "Climb" });
  else
    options.push({
      choice: { kind: "journey", peak: nearestPeak(world) },
      label: "Peak",
    });
  return { options, title: "Walk", ...at(x, y) };
}

export function wheelRing(x: number, y: number): Ring {
  return {
    options: [
      { choice: { kind: "wait", span: "season" }, label: "Season" },
      { choice: { kind: "wait", span: "year" }, label: "Year" },
      { choice: { kind: "wait", span: "decade" }, label: "Decade" },
      { choice: { kind: "history" }, label: "Tapestry" },
      { choice: { kind: "seal" }, label: "Seal" },
    ],
    title: "Turn the wheel",
    ...at(x, y),
  };
}

export const answerChoices: readonly RingOption[] = stanceTitle.map(
  (label, answer) => ({ choice: { answer, kind: "commune" }, label }),
);

// Where each option of a ring sits, clockwise from the top.
export function optionPlaces(
  ring: Ring,
): readonly { readonly x: number; readonly y: number }[] {
  return ring.options.map((_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / ring.options.length;
    return {
      x: ring.x + Math.cos(angle) * ringRadius,
      y: ring.y + Math.sin(angle) * ringRadius,
    };
  });
}

// The option under a point, or -1.
export function optionAt(ring: Ring, x: number, y: number): number {
  return optionPlaces(ring).findIndex(
    (place) => Math.hypot(place.x - x, place.y - y) <= optionRadius,
  );
}
