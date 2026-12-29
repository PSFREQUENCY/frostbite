// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { createPad } from "../src/page/pad.ts";

const padWith = (
  pressed: readonly number[],
  axes: readonly number[] = [0, 0],
) => ({
  axes,
  buttons: Array.from({ length: 16 }, (_, k) => ({
    pressed: pressed.includes(k),
  })),
});

describe("a controller", () => {
  it("plays as the keys do, and carries a highlight across a card's buttons", () => {
    const heard: string[] = [];
    window.addEventListener("keydown", (event) => heard.push(`+${event.code}`));
    window.addEventListener("keyup", (event) => heard.push(`-${event.code}`));
    let state = padWith([]);
    let open: HTMLElement | null = null;
    const pad = createPad(
      document,
      () => [null, state],
      () => open,
    );
    pad.poll();
    expect(heard).toEqual([]);
    state = padWith([0, 2], [0.9, -0.8]);
    pad.poll();
    pad.poll();
    expect(heard).toEqual(["+Enter", "+Space", "+ArrowRight", "+ArrowUp"]);
    state = padWith([]);
    pad.poll();
    expect(heard.slice(4)).toEqual([
      "-Enter",
      "-Space",
      "-ArrowRight",
      "-ArrowUp",
    ]);
    // A card up: the cross moves the highlight, A presses it, B is no.
    const card = document.createElement("div");
    const pressed: string[] = [];
    for (const name of ["Share", "Save", "Collect"]) {
      const button = document.createElement("button");
      button.textContent = name;
      button.addEventListener("click", () => pressed.push(name));
      card.append(button);
    }
    document.body.replaceChildren(card);
    open = card;
    heard.length = 0;
    for (const press of [
      [15],
      [],
      [15],
      [],
      [14],
      [],
      [0],
      [],
      [1],
      [],
    ] as const) {
      state = padWith(press);
      pad.poll();
    }
    // Right from nothing lit is the first, again the second, left back to the first; A presses it.
    expect(document.activeElement?.textContent).toBe("Share");
    expect(pressed).toEqual(["Share"]);
    expect(heard).toEqual(["+Escape"]);
    state = padWith([], [0, 0.9]);
    pad.poll();
    expect(document.activeElement?.textContent).toBe("Save");
    // Up goes back; the stick the other ways too; and a pad with no sticks at all is heard.
    for (const [press, axes] of [
      [[], [0, 0]],
      [[12], [0, 0]],
      [[], [0, 0]],
      [[], [-0.9, 0]],
      [[4, 5, 6, 7, 8, 9], []],
      [[], []],
    ] as const) {
      state = padWith([...press], [...axes]);
      pad.poll();
    }
    expect(document.activeElement?.textContent).toBe("Collect");
    open = document.createElement("div");
    state = padWith([13]);
    pad.poll();
  });
});
