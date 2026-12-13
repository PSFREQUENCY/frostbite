import { el } from "./ui/dom.ts";
import { openingWords } from "./ui/town-words.ts";
import { openingCut } from "./view/opening.ts";

// The opening's words over the flight: a line over the street, then one as it drops toward the Fate Gate (whose own way in carries the
// title: `ui/gate.ts`); and how to skip it. Each stretch has its own key so the page draws it once.

export { openingLength } from "./view/opening.ts";

export const openingStage = (t: number): number => (t < openingCut ? 0 : 1);

export function openingCard(stage: number): HTMLElement {
  const made = el("div", `opening stage${String(stage)}`);
  made.append(
    el("p", "line", stage === 0 ? openingWords.street : openingWords.gate),
    el("p", "skip", openingWords.skip),
  );
  return made;
}
