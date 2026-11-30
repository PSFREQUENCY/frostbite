import { maxLedger } from "./constants.ts";
import type { Entry, EntryKind, World } from "./types.ts";

// The Event Ledger: an append-only record of what happened, in order. It is the ground truth the chronicler, the people and the Archons
// speak from. The last entries are kept word for word; what they add up to is kept in the counters for ever.

// What the world did in answer to a deed, rather than the deed itself: each one caused by the wanderer's line is an echo.
const consequences: ReadonlySet<EntryKind> = new Set<EntryKind>([
  "bandit-rise",
  "defection",
  "famine",
  "golden",
  "inherit-grudge",
  "mended",
  "pupil-rise",
  "raid",
  "raised",
  "rebuilt",
  "relic",
  "stranger",
]);

export const isConsequence = (kind: EntryKind): boolean =>
  consequences.has(kind);

export interface EntryFields {
  readonly cause?: number;
  readonly kind: EntryKind;
  readonly place?: string;
  readonly size?: number;
  readonly what?: string;
  readonly who?: string;
}

// Misfortunes that repeat season after season are written once a year for a place; the ledger is a history, not a tally.
const yearly: ReadonlySet<EntryKind> = new Set<EntryKind>(["famine", "raid"]);
const kinds: readonly EntryKind[] = [...consequences];

// An echo is counted once for each different thing a deed set moving: a burned mill's famine is one echo, however many winters it lasts.
function echo(world: World, cause: number, kind: EntryKind): void {
  if (cause < 0) return;
  const key = cause * 64 + kinds.indexOf(kind);
  if (world.echoed.includes(key)) return;
  world.echoed.push(key);
  world.counters.echoes += 1;
}

// Writes an entry and returns its id. A consequence with a cause in the wanderer's deeds counts as an echo.
export function record(world: World, fields: EntryFields): number {
  if (yearly.has(fields.kind)) {
    const recent = world.ledger.find(
      (entry) =>
        entry.kind === fields.kind &&
        entry.place === (fields.place ?? "") &&
        world.week - entry.week < 52,
    );
    if (recent !== undefined) {
      echo(world, fields.cause ?? -1, fields.kind);
      return recent.id;
    }
  }
  const id = world.nextEntry;
  world.nextEntry += 1;
  const entry: Entry = {
    cause: fields.cause ?? -1,
    id,
    kind: fields.kind,
    place: fields.place ?? "",
    size: fields.size ?? 1,
    week: world.week,
    what: fields.what ?? "",
    who: fields.who ?? "",
  };
  world.ledger.push(entry);
  if (world.ledger.length > maxLedger) world.ledger.shift();
  if (isConsequence(entry.kind)) echo(world, entry.cause, entry.kind);
  return id;
}

export const entryById = (world: World, id: number): Entry | undefined =>
  world.ledger.find((entry) => entry.id === id);

// What happened because of an entry: the entries that name it as their cause.
export const effectsOf = (world: World, id: number): readonly Entry[] =>
  world.ledger.filter((entry) => entry.cause === id);
