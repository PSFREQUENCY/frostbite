import { fateSymbols } from "../rules/fate.ts";
import { button, el } from "./dom.ts";
import { gateWords, symbols } from "./feed-words.ts";
import { words } from "./words.ts";

// The Fate Gate's panel, under the hologram of the symbol the player is on: its name, the arrows either side to move to the next or
// the last (the arrow keys and Tab do the same), and fate's button to touch it (Enter too). There is no choosing one's own wrestler at
// the gate: fate picks.

export interface GatePanel {
  readonly root: HTMLElement;
  key(name: string): void;
  hover(): number;
}

export interface GateOptions {
  readonly onHover: (symbol: number) => void;
  readonly onPick: (symbol: number) => void;
  readonly onBack: () => void;
}

export function createGatePanel(options: GateOptions): GatePanel {
  const root = el("section", "gate holo");
  let at = 0;
  const named = el("p", "symbol-name", symbols[0]?.[1] ?? "");
  const count = el("p", "symbol-count", "");
  const light = (index: number): void => {
    at = (index + fateSymbols) % fateSymbols;
    named.textContent = symbols[at]?.[1] ?? "";
    count.textContent = `${String(at + 1)} / ${String(fateSymbols)}`;
    options.onHover(at);
  };
  light(0);
  const cycle = el("div", "cycle");
  const back = button("◀", () => light(at - 1), "turn");
  back.setAttribute("aria-label", gateWords.last);
  const next = button("▶", () => light(at + 1), "turn");
  next.setAttribute("aria-label", gateWords.next);
  cycle.append(back, named, next);
  const actions = el("div", "actions");
  actions.append(
    button(words.back, options.onBack),
    button(gateWords.open, () => options.onPick(at), "primary"),
  );
  root.append(
    el("h2", "", gateWords.title),
    el("p", "gate-line", gateWords.line),
    cycle,
    count,
    actions,
  );
  return {
    hover: () => at,
    key(name) {
      if (name === "left" || name === "up") light(at - 1);
      else if (name === "right" || name === "down" || name === "tab")
        light(at + 1);
      else if (name === "enter") options.onPick(at);
      else if (name === "back") options.onBack();
    },
    root,
  };
}
