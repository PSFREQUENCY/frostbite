import { readFileSync } from "node:fs";
import { join } from "node:path";

// The game's page in jsdom: the body of `index.html`, put in the document fresh for each test that asks.
const body =
  /<body>([\s\S]*)<\/body>/u.exec(
    readFileSync(join(import.meta.dirname, "../../index.html"), "utf8"),
  )?.[1] ?? "";

export function loadPage(): void {
  document.body.innerHTML = body;
}

export const byId = <T extends HTMLElement>(
  id: string,
  kind: new () => T,
): T => {
  const found = document.getElementById(id);
  if (!(found instanceof kind)) throw new Error(`no #${id}`);
  return found;
};

export const key = (
  type: "keydown" | "keyup",
  code: string,
  target: EventTarget = window,
  init: KeyboardEventInit = {},
): void =>
  void target.dispatchEvent(
    new KeyboardEvent(type, { bubbles: true, code, key: code, ...init }),
  );

// jsdom has no PointerEvent: a mouse event with a pointer id stands in for one.
export function pointer(
  target: EventTarget,
  type: string,
  pointerId: number,
  clientX: number,
  clientY: number,
  button = 0,
): void {
  const event = new MouseEvent(type, {
    bubbles: true,
    button,
    cancelable: true,
    clientX,
    clientY,
  });
  Object.defineProperty(event, "pointerId", { value: pointerId });
  target.dispatchEvent(event);
}
