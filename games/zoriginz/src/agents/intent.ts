import { placeTarget, type Act } from "../rules/acts.ts";
import { peaks } from "../rules/chunks.ts";
import type { Span } from "../rules/constants.ts";
import { sells } from "../rules/people.ts";
import { here, living } from "../rules/settlements.ts";
import type { Person, World } from "../rules/types.ts";
import {
  digWords,
  dirWords,
  downWords,
  goodWords,
  peakWords,
  roleWords,
  stanceWords,
  travelWords,
  upWords,
  verbWords,
  waitWords,
  workWords,
} from "./intent-words.ts";

// Freeform intent: a line the player types ("burn the mill", "teach Tam", "go to the ash peak", "let it go") read into one of the
// choices the rules take. It reads words, not grammar, and never guesses past what the words say. A model may read the same line instead
// (npcAgent.ts, archonAgent.ts); either way the result is only a proposal the rules check.
export type Intent =
  | { readonly kind: "act"; readonly act: Act }
  | { readonly kind: "climb"; readonly dir: 1 | -1 }
  | { readonly kind: "commune"; readonly answer: number }
  | { readonly kind: "journey"; readonly peak: number }
  | { readonly kind: "seal" }
  | { readonly kind: "travel"; readonly dir: number }
  | { readonly kind: "unknown"; readonly reason: string }
  | { readonly kind: "dig" }
  | { readonly kind: "wait"; readonly span: Span };

const lookup = <T>(
  table: Readonly<Record<string, T>>,
  word: string,
): T | undefined => (Object.hasOwn(table, word) ? table[word] : undefined);
const first = <T>(
  words: readonly string[],
  table: Readonly<Record<string, T>>,
): T | undefined =>
  words.map((word) => lookup(table, word)).find((found) => found !== undefined);

export const wordsOf = (text: string): readonly string[] =>
  text
    .toLowerCase()
    .replace(/let go/gu, "release")
    .replace(/ten years/gu, "decade")
    .split(/[^a-z]+/u)
    .filter((word) => word !== "");

// The peak whose foot is fewest stretches away.
export function nearestPeak(world: World): number {
  const away = peaks(world.seed).map((base) =>
    Math.max(Math.abs(base.x - world.x), Math.abs(base.y - world.y)),
  );
  return away.indexOf(Math.min(...away));
}

// The direction from the wanderer toward a peak's base, as one of the eight.
export function toward(world: World, peak: number): number {
  const base = peaks(world.seed)[peak] ?? { x: 0, y: 0 };
  const dx = Math.sign(base.x - world.x);
  const dy = Math.sign(base.y - world.y);
  const table = [
    [7, 0, 1],
    [6, 0, 2],
    [5, 4, 3],
  ];
  return table[dy + 1]?.[dx + 1] ?? 0;
}

function target(
  world: World,
  words: readonly string[],
  people: readonly Person[],
): number | null {
  const named = people.find((one) => words.includes(one.name.toLowerCase()));
  if (named !== undefined) return named.id;
  const role = first(words, roleWords);
  const holder =
    role === undefined ? undefined : people.find((one) => one.role === role);
  if (holder !== undefined) return holder.id;
  const work = first(words, workWords);
  if (work !== undefined) return -work - 1;
  const place = here(world)?.name.toLowerCase() ?? "\u0000";
  return words.some((word) =>
    ["everyone", "here", "people", "town", "village", place].includes(word),
  )
    ? placeTarget
    : null;
}

function deed(world: World, words: readonly string[]): Intent {
  const place = here(world);
  const people = place === undefined ? [] : living(place);
  const verb = first(words, verbWords);
  const good = first(words, goodWords);
  // The word that names the deed names nobody too: "guard the village" guards the village, not its guard.
  const named = words.find((word) => lookup(verbWords, word) !== undefined);
  let aim = target(
    world,
    words.filter((word) => word !== named),
    people,
  );
  if (verb === "trade" || (verb === undefined && good !== undefined)) {
    const seller =
      aim !== null && aim >= 0
        ? people.find((one) => one.id === aim)
        : people.find(
            (one) =>
              good !== undefined && (sells[one.role] ?? []).includes(good),
          );
    if (seller === undefined)
      return {
        kind: "unknown",
        reason: "Name who to trade with, and for what.",
      };
    const wanted = good ?? (sells[seller.role] ?? [])[0];
    if (wanted === undefined)
      return { kind: "unknown", reason: `${seller.name} has nothing to sell.` };
    return {
      act: { good: wanted, target: seller.id, verb: "trade" },
      kind: "act",
    };
  }
  if (verb === "protect" && aim === null) aim = placeTarget;
  if (aim === null)
    return {
      kind: "unknown",
      reason:
        verb === undefined
          ? "The world waits for a clearer intent."
          : "Name who or what.",
    };
  return {
    act: { good: "", target: aim, verb: verb ?? "observe" },
    kind: "act",
  };
}

export function readIntent(world: World, text: string): Intent {
  const words = wordsOf(text);
  if (words.length === 0)
    return { kind: "unknown", reason: "Say what you will do." };
  if (world.communion !== null) {
    // "Let it go" is a release, though none of its words is one alone.
    const answer =
      words.includes("let") && words.includes("go")
        ? 2
        : first(words, stanceWords);
    return answer === undefined
      ? {
          kind: "unknown",
          reason: "The Archon waits: hold, burn, release, or offer.",
        }
      : { answer, kind: "commune" };
  }
  if (
    words.includes("seal") ||
    (words.includes("end") && words.includes("chronicle"))
  )
    return { kind: "seal" };
  if (words.some((word) => upWords.has(word))) return { dir: 1, kind: "climb" };
  if (world.climb.band > 0 && words.some((word) => downWords.has(word)))
    return { dir: -1, kind: "climb" };
  const dir = first(words, dirWords);
  const peak =
    first(words, peakWords) ??
    (words.includes("mountain") || words.includes("peak")
      ? nearestPeak(world)
      : undefined);
  if (words.some((word) => travelWords.has(word)) || dir !== undefined) {
    if (dir !== undefined) return { dir, kind: "travel" };
    if (peak !== undefined) return { kind: "journey", peak };
  }
  if (words.some((word) => digWords.has(word))) return { kind: "dig" };
  if (words.some((word) => waitWords.has(word))) {
    const span: Span = words.includes("decade")
      ? "decade"
      : words.includes("year")
        ? "year"
        : "season";
    return { kind: "wait", span };
  }
  return deed(world, words);
}
