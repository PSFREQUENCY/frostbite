import { dateOf } from "../agents/lexicon.ts";
import { lineOf } from "../agents/narrate.ts";
import { effectsOf, isConsequence } from "../rules/ledger.ts";
import { legacyParts } from "../rules/score.ts";
import type { Entry, EntryKind, World } from "../rules/types.ts";

// The Living Tapestry: the chronicle as a tree of cause and effect. Each root is something the wanderer's line did or reached; under it hang
// the things it set moving, and under those the things they set moving in turn, generation after generation, as far as the ledger holds
// them. Under the tree, what the legacy is made of. It is page text in an overlay of its own, opened from the Time Wheel or the H key.
// Births, deaths and fires are part of the world's own life, not threads of the chronicle; they still appear where a thread leads to them.
const quiet: ReadonlySet<EntryKind> = new Set<EntryKind>([
  "birth",
  "death",
  "fire",
]);

export function rootsOf(world: World): readonly Entry[] {
  const ids = new Set(world.ledger.map((entry) => entry.id));
  return world.ledger.filter(
    (entry) =>
      !isConsequence(entry.kind) &&
      !quiet.has(entry.kind) &&
      (entry.cause < 0 || !ids.has(entry.cause)),
  );
}

// The threads the tapestry has room for: those that set the most moving, then the latest, told in the order they began.
export function threadsOf(world: World, room = 40): readonly Entry[] {
  const moved = new Map<number, number>();
  for (const entry of world.ledger)
    moved.set(entry.cause, (moved.get(entry.cause) ?? 0) + 1);
  return [...rootsOf(world)]
    .sort(
      (a, b) => (moved.get(b.id) ?? 0) - (moved.get(a.id) ?? 0) || b.id - a.id,
    )
    .slice(0, room)
    .sort((a, b) => a.id - b.id);
}

function branch(
  document: Document,
  world: World,
  entry: Entry,
  depth: number,
): HTMLLIElement {
  const item = document.createElement("li");
  const line = document.createElement("p");
  line.textContent = `${dateOf(entry.week)}. ${lineOf(world, entry)}`;
  item.append(line);
  item.classList.toggle("echo", isConsequence(entry.kind));
  const effects = effectsOf(world, entry.id);
  if (effects.length > 0 && depth < 5) {
    const list = document.createElement("ol");
    list.append(
      ...effects.map((effect) => branch(document, world, effect, depth + 1)),
    );
    item.append(list);
  }
  return item;
}

export interface TapestryParts {
  readonly close: HTMLButtonElement;
  readonly panel: HTMLElement;
  readonly threads: HTMLElement;
  readonly totals: HTMLElement;
}

export interface Tapestry {
  close(): void;
  readonly open: () => boolean;
  show(world: World): void;
}

const partNames: Readonly<Record<string, string>> = {
  ages: "Ages set",
  echoes: "Echoes",
  generations: "Generations",
  mended: "Debts repaid",
  places: "Places known",
  pupils: "Pupils risen",
  relics: "Relics found",
  summits: "Summits",
  tunnels: "Tunnel and shelter",
  years: "Years",
};

export function createTapestry(
  parts: TapestryParts,
  onClose: () => void,
): Tapestry {
  const close = (): void => {
    parts.panel.hidden = true;
    onClose();
  };
  parts.close.addEventListener("click", close);
  return {
    close,
    open: () => !parts.panel.hidden,
    show(world) {
      const document = parts.panel.ownerDocument;
      const list = document.createElement("ol");
      list.append(
        ...threadsOf(world).map((entry) => branch(document, world, entry, 0)),
      );
      parts.threads.replaceChildren(list);
      const totals = Object.entries(legacyParts(world)).map(([part, value]) => {
        const item = document.createElement("li");
        item.textContent = `${partNames[part] ?? part}: ${String(value)}`;
        return item;
      });
      parts.totals.replaceChildren(...totals);
      parts.panel.hidden = false;
      parts.close.focus();
    },
  };
}
