import { fateSymbols } from "../rules/fate.ts";
import { button, el } from "./dom.ts";
import { gateWords, symbols } from "./feed-words.ts";
import { words } from "./words.ts";

// The Fate Gate's panel: the twenty-one symbols as buttons (the arrows walk them, Enter picks), with the one under the cursor glowing on
// the gate behind. Where the gate is drawn, each button sits over its symbol round the door, so the symbols themselves are tapped;
// without a picture they stand in a grid. Picking one asks fate for a wrestler.

export interface GatePanel {
  readonly root: HTMLElement;
  key(name: string): void;
  hover(): number;
  // Lays the buttons over the symbols on screen (0 to 1 across and down), or back in a grid (none).
  place(spots: readonly (readonly [number, number])[]): void;
}

export interface GateOptions {
  readonly onHover: (symbol: number) => void;
  readonly onPick: (symbol: number) => void;
  readonly onBack: () => void;
  // Choosing a wrestler oneself instead.
  readonly onSelf: () => void;
}

const across = 7;

export function createGatePanel(options: GateOptions): GatePanel {
  const root = el("section", "gate");
  let at = 0;
  const grid = el("div", "symbols");
  const named = el("p", "symbol-name", symbols[0]?.[1] ?? "");
  // Moves the glow (and the name under the grid) without rebuilding the buttons, so a tap lands on the button it was aimed at.
  const light = (index: number): void => {
    at = index;
    grid
      .querySelectorAll("button")
      .forEach((each, place) => each.classList.toggle("on", place === index));
    named.textContent = symbols[index]?.[1] ?? "";
    options.onHover(index);
  };
  symbols.forEach(([glyph, name], index) => {
    const made = button(
      glyph,
      () => options.onPick(index),
      index === 0 ? "symbol on" : "symbol",
    );
    made.title = name;
    made.setAttribute("aria-label", name);
    made.addEventListener("pointerenter", () => light(index));
    made.addEventListener("focus", () => light(index));
    grid.append(made);
  });
  const actions = el("div", "actions");
  actions.append(
    button(words.back, options.onBack),
    button(gateWords.pick, options.onSelf, "choice"),
  );
  root.append(
    el("h2", "", gateWords.title),
    el("p", "gate-line", gateWords.line),
    grid,
    named,
    actions,
  );
  return {
    hover: () => at,
    place(spots) {
      const around = spots.length === fateSymbols;
      root.classList.toggle("around", around);
      grid.querySelectorAll("button").forEach((each, index) => {
        const [x = 0, y = 0] = spots[index] ?? [];
        each.style.left = around ? `${(x * 100).toFixed(2)}%` : "";
        each.style.top = around ? `${(y * 100).toFixed(2)}%` : "";
      });
    },
    key(name) {
      const step =
        name === "left"
          ? -1
          : name === "right"
            ? 1
            : name === "up"
              ? -across
              : name === "down"
                ? across
                : 0;
      if (step !== 0) light((at + step + fateSymbols) % fateSymbols);
      else if (name === "enter") options.onPick(at);
      else if (name === "back") options.onBack();
    },
    root,
  };
}
