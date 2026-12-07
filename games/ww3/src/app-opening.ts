import { el } from "./ui/dom.ts";
import { openingWords } from "./ui/town-words.ts";
import { openingCut, openingLength } from "./view/opening.ts";

// The opening's words over the flight: a line over the street, the title as the Fate Gate comes into view, then the call to choose a
// symbol; and how to skip it. Each stretch has its own key so the page draws it once.

export { openingLength } from "./view/opening.ts";

export function openingStage(t: number): number {
  if (t < openingCut) return 0;
  return t < openingLength - 2.2 ? 1 : 2;
}

export function openingCard(stage: number): HTMLElement {
  const made = el("div", `opening stage${String(stage)}`);
  if (stage === 0) made.append(el("p", "line", openingWords.street));
  else {
    made.append(
      el("p", "kicker", openingWords.kicker),
      el("p", "title", openingWords.title),
      el("p", "line", stage === 1 ? openingWords.gate : openingWords.choose),
    );
  }
  made.append(el("p", "skip", openingWords.skip));
  return made;
}
