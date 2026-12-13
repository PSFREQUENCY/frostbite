import { nearestPeak } from "../agents/intent.ts";
import { roleTitle, workTitle } from "../agents/lexicon.ts";
import { placeTarget } from "../rules/acts.ts";
import { here, living } from "../rules/settlements.ts";
import { works, type Verb, type World } from "../rules/types.ts";
import type { Hit } from "../screen/hit.ts";
import {
  deedRing,
  goodsRing,
  optionAt,
  walkRing,
  wheelRing,
  type Choice,
  type Ring,
} from "../screen/rings.ts";
import type { SceneModel } from "../screen/scene.ts";
import { compass, deedKeys, type Action } from "./actions.ts";

export type { Action } from "./actions.ts";

// The director turns what the hands did (a key, or a tap on the stage) into what the page should do: make a choice the rules will judge,
// change what is selected or which ring is open, open the tapestry, or ask the player to type. It is pure, so every key and tap is tested
// without a page; `main.ts` only carries out its commands.
export interface Ui {
  readonly chosen: number;
  readonly ring: Ring | null;
  // A sealing waits for a second press: sealing ends the chronicle for good.
  readonly sealArmed: boolean;
  readonly selected: number | null;
}

export const freshUi: Ui = {
  chosen: 0,
  ring: null,
  sealArmed: false,
  selected: null,
};

export type Command =
  | { readonly kind: "choice"; readonly choice: Choice; readonly ui: Ui }
  | { readonly kind: "history" }
  | { readonly kind: "speak" }
  | { readonly kind: "ui"; readonly ui: Ui; readonly line?: string };

const choose = (choice: Choice, ui: Ui): Command => ({
  choice,
  kind: "choice",
  ui: { ...ui, ring: null, sealArmed: false },
});
const sealConfirm = "Seal the chronicle? Choose Seal again to end it for good.";

// The people and works of the place, in the order the selection keys step through them.
export function selectables(world: World): readonly number[] {
  const place = here(world);
  if (place === undefined) return [];
  const people = living(place)
    .slice(0, 10)
    .map((one) => one.id);
  const standing = place.works.flatMap((level, index) =>
    level > 0 || (place.built[index] ?? 0) > 0 ? [-index - 1] : [],
  );
  return [...people, ...standing];
}

export function titleOf(world: World, target: number): string {
  if (target === placeTarget) return here(world)?.name ?? "";
  if (target < 0) return `The ${workTitle[works[-target - 1] ?? "mill"]}`;
  const person = here(world)?.people.find((one) => one.id === target);
  return person === undefined
    ? ""
    : `${person.name}, ${roleTitle[person.role]}`;
}

function pick(world: World, ui: Ui, option: number): Command {
  const ring = ui.ring;
  const chosen = ring?.options[option]?.choice;
  if (ring === null || chosen === undefined)
    return { kind: "ui", ui: { ...ui, ring: null } };
  if (chosen.kind === "goods") {
    const goods = goodsRing(world, chosen.target, ring.x, ring.y);
    return goods === null
      ? {
          kind: "ui",
          line: "They have nothing to sell.",
          ui: { ...ui, ring: null },
        }
      : { kind: "ui", ui: { ...ui, chosen: 0, ring: goods } };
  }
  if (chosen.kind === "history") return { kind: "history" };
  if (chosen.kind === "seal" && !ui.sealArmed)
    return {
      kind: "ui",
      line: sealConfirm,
      ui: { ...ui, ring: null, sealArmed: true },
    };
  return choose(chosen, ui);
}

function deedOnSelection(world: World, ui: Ui, verb: Verb): Command {
  if (ui.selected === null)
    return {
      kind: "ui",
      line: "Choose someone first: the [ and ] keys, or a click.",
      ui,
    };
  if (verb === "trade") {
    const goods = goodsRing(world, ui.selected, 800, 450);
    return goods === null
      ? { kind: "ui", line: "They have nothing to sell.", ui }
      : { kind: "ui", ui: { ...ui, chosen: 0, ring: goods } };
  }
  return choose({ good: "", kind: "act", target: ui.selected, verb }, ui);
}

export function onKey(
  world: World,
  model: SceneModel,
  ui: Ui,
  action: Action,
): Command {
  if (model.mode === "summit") {
    const answer = ["deed1", "deed2", "deed3", "deed4"].indexOf(action);
    if (answer >= 0) return choose({ answer, kind: "commune" }, ui);
  }
  const ring = ui.ring;
  if (ring !== null && action !== "close") {
    const count = ring.options.length;
    if (action === "east" || action === "south" || action === "next")
      return { kind: "ui", ui: { ...ui, chosen: (ui.chosen + 1) % count } };
    if (action === "west" || action === "north" || action === "previous")
      return {
        kind: "ui",
        ui: { ...ui, chosen: (ui.chosen + count - 1) % count },
      };
    if (action === "ring" || action === "start")
      return pick(world, ui, ui.chosen);
  }
  const dir = compass[action];
  if (world.climb.band > 0 && (action === "north" || action === "south"))
    return choose({ dir: action === "north" ? 1 : -1, kind: "climb" }, ui);
  if (dir !== undefined) return choose({ dir, kind: "travel" }, ui);
  const index = deedKeys.findIndex(
    (_, at) => action === `deed${String(at + 1)}`,
  );
  const deed = deedKeys[index];
  if (deed !== undefined) return deedOnSelection(world, ui, deed);
  switch (action) {
    case "up":
    case "down":
      return choose({ dir: action === "up" ? 1 : -1, kind: "climb" }, ui);
    case "season":
    case "year":
    case "decade":
      return choose({ kind: "wait", span: action }, ui);
    case "dig":
      return choose({ kind: "dig" }, ui);
    case "mountain":
      return choose({ kind: "journey", peak: nearestPeak(world) }, ui);
    case "history":
      return { kind: "history" };
    case "speak":
      return { kind: "speak" };
    case "seal":
      return ui.sealArmed
        ? choose({ kind: "seal" }, ui)
        : { kind: "ui", line: sealConfirm, ui: { ...ui, sealArmed: true } };
    case "close":
      return {
        kind: "ui",
        ui: {
          ...ui,
          ring: null,
          sealArmed: false,
          selected: ring === null ? null : ui.selected,
        },
      };
    case "previous":
    case "next": {
      const order = selectables(world);
      if (order.length === 0) return { kind: "ui", ui };
      // From nobody chosen, the next is the first and the previous the last.
      const at = ui.selected === null ? -1 : order.indexOf(ui.selected);
      const to =
        action === "next" ? at + 1 : at < 0 ? order.length - 1 : at - 1;
      const selected = order[(to + order.length) % order.length] ?? null;
      return { kind: "ui", ui: { ...ui, selected } };
    }
    case "ring":
    case "start": {
      const opened =
        ui.selected === null
          ? walkRing(world, model.wanderer.x, model.wanderer.y - 60)
          : deedRing(
              ui.selected,
              titleOf(world, ui.selected),
              model.focus.x,
              model.focus.y,
            );
      return { kind: "ui", ui: { ...ui, chosen: 0, ring: opened } };
    }
    default:
      return { kind: "ui", ui };
  }
}

export function onTap(
  world: World,
  model: SceneModel,
  ui: Ui,
  point: { readonly x: number; readonly y: number },
  hit: Hit,
): Command {
  if (ui.ring !== null) {
    const option = optionAt(ui.ring, point.x, point.y);
    return option >= 0
      ? pick(world, ui, option)
      : { kind: "ui", ui: { ...ui, ring: null } };
  }
  switch (hit.kind) {
    case "sigil":
      return choose({ answer: hit.stance, kind: "commune" }, ui);
    case "peak":
      return choose({ kind: "journey", peak: hit.peak }, ui);
    case "person":
      return {
        kind: "ui",
        ui: {
          ...ui,
          chosen: 0,
          ring: deedRing(hit.id, titleOf(world, hit.id), point.x, point.y),
          selected: hit.id,
        },
      };
    case "work": {
      const target = -hit.index - 1;
      return {
        kind: "ui",
        ui: {
          ...ui,
          chosen: 0,
          ring: deedRing(
            target,
            titleOf(world, target),
            point.x,
            point.y - 120,
          ),
          selected: target,
        },
      };
    }
    case "sky":
      return model.mode === "summit"
        ? { kind: "ui", ui }
        : {
            kind: "ui",
            ui: { ...ui, chosen: 0, ring: wheelRing(point.x, point.y + 120) },
          };
    case "ground":
      return model.mode === "summit"
        ? { kind: "ui", ui }
        : {
            kind: "ui",
            ui: {
              ...ui,
              chosen: 0,
              ring: walkRing(world, model.wanderer.x, model.wanderer.y - 60),
              selected: null,
            },
          };
  }
}
