import { directiveName } from "../rules/directives.ts";
import type { Entry, EntryKind, World } from "../rules/types.ts";
import { dateOf } from "./lexicon.ts";
import { lineOf } from "./narrate.ts";

// The Chronicler narrates an era when the wheel turns: the few things that mattered since the last turn, in order, under a title. The local
// chronicler picks them by weight from the ledger; a model may retell them (the prompt and parser are here), but only from those lines.
const weight: Partial<Record<EntryKind, number>> = {
  age: 10,
  "bandit-rise": 9,
  death: 4,
  defection: 6,
  famine: 6,
  golden: 7,
  "inherit-grudge": 8,
  lost: 9,
  mended: 8,
  "pupil-rise": 8,
  raid: 5,
  raised: 4,
  rebuilt: 5,
  succession: 9,
};

export interface Chronicle {
  readonly lines: readonly string[];
  readonly title: string;
}

// What happened since `since` worth telling, heaviest first, at most `most`, then put back in order.
export function eraEntries(
  world: World,
  since: number,
  most = 4,
): readonly Entry[] {
  const told = world.ledger.filter(
    (entry) => entry.week > since && (weight[entry.kind] ?? 0) > 0,
  );
  const kept = [...told]
    .sort(
      (a, b) => (weight[b.kind] ?? 0) - (weight[a.kind] ?? 0) || b.id - a.id,
    )
    .slice(0, most);
  return kept.sort((a, b) => a.id - b.id);
}

function titleOf(world: World, since: number): string {
  const years = Math.floor((world.week - since) / 52);
  const span =
    years >= 10
      ? "A decade turns"
      : years >= 1
        ? "A year turns"
        : "A season turns";
  const ages = world.directives.flatMap((slot, archon) =>
    slot > 0 ? [directiveName(archon, slot)] : [],
  );
  return ages.length === 0
    ? `${span}: ${dateOf(world.week)}`
    : `${span}: ${dateOf(world.week)}, in the ${ages.join(" and the ")}`;
}

export function localChronicle(world: World, since: number): Chronicle {
  const lines = eraEntries(world, since).map(
    (entry) => `${dateOf(entry.week)}. ${lineOf(world, entry)}`,
  );
  return {
    lines:
      lines.length === 0
        ? ["The seasons pass quietly, and the world keeps its counsel."]
        : lines,
    title: titleOf(world, since),
  };
}

export function chroniclerPrompt(world: World, since: number): string {
  return [
    "You are the Chronicler of ZoriginZ. Retell the era below in at most four short lines and give it a title of at most eight words.",
    "Use only these facts; never add a person, place or event. Family friendly.",
    'Reply with one JSON object and nothing else: {"title": "<title>", "lines": ["<line>", ...]}',
    "FACTS:",
    ...eraEntries(world, since).map(
      (entry) => `- ${dateOf(entry.week)}: ${lineOf(world, entry)}`,
    ),
  ].join("\n");
}

export function parseChronicle(raw: string): Chronicle | null {
  let value: unknown;
  try {
    value = JSON.parse(raw.trim());
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return null;
  const title: unknown = "title" in value ? value.title : undefined;
  const lines: unknown = "lines" in value ? value.lines : undefined;
  if (typeof title !== "string" || title.trim() === "" || title.length > 80)
    return null;
  if (!Array.isArray(lines) || lines.length === 0 || lines.length > 4)
    return null;
  const kept = lines.filter(
    (line): line is string =>
      typeof line === "string" && line.trim() !== "" && line.length <= 200,
  );
  return kept.length === lines.length
    ? { lines: kept.map((line) => line.trim()), title: title.trim() }
    : null;
}
