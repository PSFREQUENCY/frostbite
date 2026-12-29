import type { Doing, Hand } from "./prompts.ts";
import { keyOf } from "./prompts.ts";

// Words that come out a letter at a time, as they are said, with the key or the button to press drawn as one. The whole line is there from
// the start, for whoever has it read out and so that nothing moves as it fills; what has not been said yet is only not seen.
export interface Speech {
  // A line from its beginning; `whole` for all of it at once.
  begin(line: string, hand: Hand, touch: boolean, whole?: boolean): void;
  readonly line: () => string;
  // Whether all of it is out.
  step(dt: number): boolean;
}
export const pace = 38;
// Whoever asks for less movement has each line all at once.
export const likesCalm = (): boolean =>
  globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
const mark = /\[(\w+)\]/u;

const isDoing = (name: string): name is Doing => name === "act";

export function createSpeech(into: HTMLElement): Speech {
  const page = into.ownerDocument;
  let line = "";
  let out = 0;
  let shown = -1;
  let pieces: { readonly node: HTMLElement; readonly text: string }[] = [];
  const draw = (): void => {
    const letters = Math.floor(out);
    if (letters === shown) return;
    shown = letters;
    let left = letters;
    for (const { node, text } of pieces) {
      if (node.tagName === "KBD") {
        // A key is whole as soon as it is come to.
        node.style.visibility = left > 0 ? "" : "hidden";
      } else {
        const [said, rest] = node.children;
        if (said !== undefined)
          said.textContent = text.slice(0, Math.max(0, left));
        if (rest !== undefined)
          rest.textContent = text.slice(Math.max(0, left));
      }
      left -= text.length;
    }
  };
  return {
    begin(next, hand, touch, whole = false) {
      line = next;
      const make = (tag: "kbd" | "span", text: string): HTMLElement => {
        const node = page.createElement(tag);
        if (tag === "kbd") node.textContent = text;
        else {
          const rest = page.createElement("span");
          rest.style.visibility = "hidden";
          node.append(page.createElement("span"), rest);
        }
        return node;
      };
      pieces = next.split(mark).flatMap((text, k) => {
        if (k % 2 === 0)
          return text === "" ? [] : [{ node: make("span", text), text }];
        if (!isDoing(text)) return [];
        if (touch)
          return [
            { node: make("span", "tap the button"), text: "tap the button" },
          ];
        const key = keyOf(text, hand);
        return [
          { node: make("span", "press "), text: "press " },
          { node: make("kbd", key), text: key },
        ];
      });
      into.replaceChildren(...pieces.map(({ node }) => node));
      const length = pieces.reduce((sum, { text }) => sum + text.length, 0);
      [out, shown] = [whole ? length : 0, -1];
      draw();
    },
    line: () => line,
    step(dt) {
      const length = pieces.reduce((sum, { text }) => sum + text.length, 0);
      out = Math.min(length, out + dt * pace);
      draw();
      return out >= length;
    },
  };
}
