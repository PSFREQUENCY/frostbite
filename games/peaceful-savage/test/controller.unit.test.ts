// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { inHand, takeInHand } from "../src/in-hand.ts";
import { attachHands, heedHands, padsNow } from "../src/page/attach.ts";
import type { PadLike } from "../src/page/pads.ts";
import { byId, loadPage, pointer } from "./support/dom.ts";
import { noted } from "./support/hands.ts";
import { joystick, pad } from "./support/pads.ts";

// What the page is doing.
let playing = true;
let running = true;
let after = false;
let choosing = false;
let inMoment = false;
let time = 0;
let pads: readonly (PadLike | null)[] = [];
const keys: string[] = [];
const hear = (event: KeyboardEvent): void => {
  if (event.type === "keydown")
    keys.push(`${event.code}${event.repeat ? " again" : ""}`);
};

function join() {
  const looked: string[] = [];
  const { calls, made } = noted({
    choosing: () => choosing,
    inMoment: () => inMoment,
    running: () => running,
  });
  const read = attachHands(byId("main"), {
    after: () => after,
    grabs: () => false,
    keys: made,
    look: ({ x, y }, nearer) => {
      looked.push([x, y, nearer].map((v) => v.toFixed(1)).join());
    },
    now: () => time,
    playing: () => playing,
    touch: made,
  });
  return { calls, looked, read };
}
// The pads as they are for so long, a frame at a time.
const hold = (now: PadLike, ms = 16): void => {
  pads = [null, now];
  for (let at = 0; at < ms; at += 16) joined.read((time += 16));
};
const tap = (...places: readonly number[]): void => {
  for (const place of places) {
    hold(pad([place]));
    hold(pad());
  }
};

// (Listeners on the window stay for the life of the file, so the page is joined once.)
loadPage();
heedHands(byId("main"));
const joined = join();
window.addEventListener("keydown", hear);

beforeEach(() => {
  [playing, running, after, choosing, inMoment] = [
    true,
    true,
    false,
    false,
    false,
  ];
  vi.stubGlobal("navigator", { getGamepads: () => pads });
  for (const id of ["card-panel", "examine", "pack-panel", "film"])
    byId(id).hidden = true;
  hold(pad());
  takeInHand(null);
  for (const list of [joined.calls, joined.looked, keys]) list.length = 0;
});
afterEach(() => vi.unstubAllGlobals());

describe("a controller in a run", () => {
  it("walks with the stick, runs with a shoulder held, and stands still when it is let go of", () => {
    hold(pad([], [0, -1]), 160);
    hold(pad([4], [0, -1]), 160);
    hold(pad([4], [1, 0]));
    hold(pad([], [0.1, 0.1]), 160);
    expect(joined.calls).toEqual([
      "walk 0.0,1.0",
      "walk 0.0,1.0 fast",
      "walk 1.0,0.0 fast",
      "stand",
    ]);
    joined.calls.length = 0;
    // The cross walks as well.
    hold(pad([12]));
    expect(joined.calls).toEqual(["walk 0.0,1.0"]);
  });

  it("has a button for each thing a key does, down and up", () => {
    tap(0, 2, 3, 1, 8, 9);
    expect(keys).toEqual(["Space", "KeyE", "KeyQ", "KeyH", "KeyI", "KeyP"]);
    expect(joined.calls).toEqual([
      "jump",
      "act true",
      "act false",
      "vision",
      "hug",
      "pause",
    ]);
  });

  it("breathes in for as long as the button is held", () => {
    hold(pad([2]), 800);
    expect(joined.calls).toEqual(["act true"]);
    hold(pad());
    expect(joined.calls).toEqual(["act true", "act false"]);
  });

  it("practises what is most worth it with the other shoulder, and answers a choice with the two", () => {
    tap(5);
    expect(joined.calls).toEqual(["practise -1"]);
    joined.calls.length = 0;
    choosing = true;
    tap(4, 5);
    expect(joined.calls).toEqual(["choose 0", "choose 1"]);
  });

  it("is pushed right over to walk away from a moment, never brushed", () => {
    inMoment = true;
    hold(pad([], [0.5, 0]), 320);
    expect(joined.calls).toEqual([]);
    hold(pad([], [0.9, 0]));
    expect(joined.calls).toEqual(["walk 0.9,0.0"]);
  });

  it("looks round with the other stick, the walk turning with it, and nearer and farther with the triggers", () => {
    hold(pad([], [0, -1, 1, 0]), 480);
    expect(joined.looked.at(-1)).toBe("1.0,0.0,0.0");
    expect(joined.calls.length).toBeGreaterThan(3);
    expect(new Set(joined.calls)).toEqual(new Set(["walk 0.0,1.0"]));
    hold(pad([7]));
    expect(joined.looked.at(-1)).toBe("0.0,0.0,1.0");
    hold(pad([6]));
    expect(joined.looked.at(-1)).toBe("0.0,0.0,-1.0");
  });

  it("goes on to the card from the show after a run", () => {
    after = true;
    tap(9, 3, 0);
    expect(keys).toEqual(["Enter", "KeyQ", "Space"]);
  });
});

describe("a joystick", () => {
  it("acts with its trigger, walks with its stick or its hat, and runs with a button", () => {
    const hat = (at: number) => joystick([], [0, 0, 0, 0, 0, 0, 0, 0, 0, at]);
    hold(hat(3.29));
    hold(hat(-1));
    hold(hat(3.29));
    expect(joined.calls).toEqual(["walk 0.0,1.0", "stand"]);
    joined.calls.length = 0;
    hold(joystick([0, 4], [1, 0]));
    expect(joined.calls).toEqual(["walk 1.0,0.0 fast", "act true"]);
  });

  it("with only a few buttons runs when pushed right over, and answers with the first two", () => {
    const few = (down: readonly number[], x: number) =>
      joystick(down, [x, 0], 4);
    hold(few([], 0.6));
    hold(few([], 1));
    expect(joined.calls).toEqual(["walk 0.6,0.0", "walk 1.0,0.0 fast"]);
    hold(few([], 0));
    joined.calls.length = 0;
    choosing = true;
    hold(few([0], 0));
    hold(few([], 0));
    hold(few([1], 0));
    expect(joined.calls).toEqual(["choose 0", "choose 1"]);
  });
});

describe("a controller out of a run", () => {
  it("turns to who leads with the stick, one for each push, and starts", () => {
    [playing, running] = [false, false];
    hold(pad([], [1, 0]), 800);
    expect(keys).toEqual([
      "ArrowRight",
      "ArrowRight again",
      "ArrowRight again",
    ]);
    hold(pad());
    tap(0);
    expect(joined.calls).toEqual(["turn 1", "start"]);
  });

  it("starts, and does not press what was picked before the stick was moved", () => {
    [playing, running] = [false, false];
    byId<HTMLButtonElement>("start").disabled = false;
    tap(5);
    expect(document.querySelectorAll("[data-picked]")).toHaveLength(1);
    hold(pad([], [1, 0]));
    expect(document.querySelectorAll("[data-picked]")).toHaveLength(0);
    hold(pad());
    tap(0);
    expect(joined.calls).toEqual(["turn 1", "start"]);
  });

  it("carries on from a pause, or picks another button with the stick", () => {
    playing = false;
    byId<HTMLButtonElement>("pause").disabled = false;
    tap(9, 0);
    expect(joined.calls).toEqual(["pause", "pause"]);
    keys.length = 0;
    hold(pad([], [1, 0]));
    hold(pad());
    expect(document.querySelectorAll('[data-picked="true"]')).toHaveLength(1);
    expect(keys).toEqual([]);
  });

  it("ends a film with a button that goes on or back, and never by moving a stick", () => {
    playing = false;
    byId("film").hidden = false;
    hold(pad([], [1, 0]), 800);
    tap(4, 5, 3, 8);
    expect(keys).toEqual([]);
    tap(0, 2, 1, 9);
    expect(keys).toEqual(["Space", "KeyE", "KeyH", "KeyP"]);
  });

  it("turns what is held up with the stick, looks closer with a trigger, and puts it away", () => {
    byId("examine").hidden = false;
    hold(pad([], [0, 1]));
    hold(pad([7]), 260);
    hold(pad());
    hold(pad([6]));
    hold(pad());
    expect(keys).toEqual(["ArrowDown", "Equal", "Equal", "Equal", "Minus"]);
    keys.length = 0;
    tap(0, 1);
    expect(keys).toEqual(["Space", "Escape"]);
    // (After a run there is no jump to be mistaken for.)
    running = false;
    keys.length = 0;
    tap(0);
    expect(keys).toEqual(["Enter"]);
  });
});

describe("what is in hand", () => {
  it("is the one last touched, and the page is told", () => {
    const main = byId("main");
    hold(pad());
    expect(inHand()).toBeNull();
    hold(pad([0]));
    expect(main.dataset.hand).toBe("controller");
    expect(byId("choice-0").dataset.key).toBe("LB");
    pointer(byId("stage"), "pointerdown", { x: 10, y: 10 });
    expect(main.dataset.hand).toBe("");
    hold(pad([], [], { id: "DualSense Wireless Controller" }));
    expect(inHand()).toBeNull();
    hold(pad([2], [], { id: "DualSense Wireless Controller" }));
    expect(inHand()?.E).toBe("□");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyZ" }));
    expect(inHand()).toBeNull();
  });

  it("is let go of when it is unplugged", () => {
    hold(pad([2], [0, -1]));
    pads = [null];
    joined.read((time += 16));
    expect(joined.calls).toEqual([
      "walk 0.0,1.0",
      "act true",
      "act false",
      "stand",
    ]);
    expect(inHand()).toBeNull();
  });

  it("is a keyboard still where the browser keeps controllers to itself", () => {
    vi.stubGlobal("navigator", {
      getGamepads: () => {
        throw new DOMException("not here", "SecurityError");
      },
    });
    expect(padsNow()).toEqual([]);
    expect(() => joined.read((time += 16))).not.toThrow();
  });
});
