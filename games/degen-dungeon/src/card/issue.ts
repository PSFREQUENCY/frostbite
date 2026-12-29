import { numberOf, since } from "./register.ts";

// A fresh number for each copy of a card held up or passed on: when it was made, this visit to the page (a random sixteen bits), which copy
// of the visit it is, what kind of thing it was played on (a phone, a tablet or a computer, nothing more exact) and how the day stood.
const session = Math.floor(Math.random() * 65_536);
let copies = 0;
const kindOf = (): number => {
  const narrow = Math.min(window.screen.width, window.screen.height);
  if (!(navigator.maxTouchPoints > 0)) return 3;
  return narrow < 600 ? 1 : 2;
};
export function issue(fields: {
  readonly card: number;
  readonly day: number;
  readonly hero: number;
  readonly score: number;
  readonly times: number;
}): string {
  copies = (copies + 1) % 64;
  return numberOf({
    ...fields,
    copy: copies,
    device: Math.floor(Math.random() * 256),
    kind: kindOf(),
    made: Math.max(0, Math.floor(Date.now() / 1_000 - since)),
    session,
  });
}
