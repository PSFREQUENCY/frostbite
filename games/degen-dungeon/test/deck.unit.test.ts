// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { createIdle, patience } from "../src/idle.ts";
import type { Hands } from "../src/page/controls.ts";
import { createDeck } from "../src/page/deck.ts";
import { createMinimap } from "../src/page/minimap.ts";
import { alwaysFor, handOf, hotFor, keyOf } from "../src/page/prompts.ts";
import { island } from "../src/rules/constants.ts";
import { spotNamed } from "../src/rules/places.ts";
import type { DayState } from "../src/rules/types.ts";
import { buildArrows, glowAt } from "../src/view/arrows.ts";
import { started } from "./support/replay.ts";

const nowhere = { down: false, up: false };
const handsOf = () => {
  const names = [
    "act",
    "answer",
    "bag",
    "gait",
    "jump",
    "look",
    "lift",
    "shoot",
    "power",
    "move",
    "no",
    "pause",
    "start",
    "tapStart",
    "turn",
  ] as const;
  const pressed: string[] = [];
  const hands = Object.fromEntries(
    names.map((name) => [
      name,
      (...given: unknown[]) => void pressed.push([name, ...given].join(" ")),
    ]),
  ) as unknown as Hands;
  return { hands, pressed };
};
const open: DayState = { ...started(1, 7, 1), x: 18_000, z: 14_000 };
const talker = (): DayState => {
  const frost = spotNamed("frost");
  if (frost === undefined) throw new Error("no Frost");
  return { ...open, x: frost.x, z: frost.z };
};

describe("the prompts", () => {
  it("offer what is in reach, up and down where there is a wall, and the freeze ray in hand", () => {
    expect(hotFor(open, nowhere)).toEqual([]);
    expect(hotFor(talker(), nowhere)[0]?.doing).toBe("act");
    expect(
      hotFor(open, { down: false, up: true }).map(({ words }) => words),
    ).toEqual(["Climb"]);
    const wall = { ...open, level: 1 };
    expect(
      hotFor(wall, { down: true, up: true }).map(({ words }) => words),
    ).toEqual(["Climb in the window", "Climb higher", "Climb down"]);
    const sky = { ...open, level: 1, ride: "heli" as const };
    expect(
      hotFor(sky, { down: true, up: true }).map(({ words }) => words),
    ).toEqual(["Rise", "Come down"]);
    expect(
      hotFor({ ...open, form: 1, gun: true }, nowhere).map(
        ({ doing }) => doing,
      ),
    ).toEqual(["shoot"]);
    expect(hotFor({ ...open, talk: "home" }, nowhere)).toEqual([]);
    expect(alwaysFor(open).map(({ doing }) => doing)).toContain("jump");
    expect(alwaysFor({ ...open, ride: "bike" })[0]?.words).toBe("Drive");
  });

  it("name every button as it is printed on what is in the player's hands", () => {
    expect([
      keyOf("up", "keys"),
      keyOf("act", "xbox"),
      keyOf("jump", "playstation"),
      keyOf("act", "nintendo"),
    ]).toEqual(["R", "A", "□", "B"]);
    expect([
      handOf("DualSense Wireless Controller"),
      handOf("Nintendo Switch Pro Controller"),
      handOf("Xbox 360 Controller"),
    ]).toEqual(["playstation", "nintendo", "xbox"]);
  });
});

describe("the deck", () => {
  afterEach(() => vi.unstubAllGlobals());
  const build = () => {
    const stage = document.createElement("div");
    document.body.replaceChildren(stage);
    const { hands, pressed } = handsOf();
    const deck = createDeck(stage, hands);
    const chips = (row: string): string[] =>
      [...stage.querySelectorAll(`.${row} .chip`)].map(
        (chip) => chip.textContent,
      );
    return { chips, deck, pressed, stage };
  };

  it("draws the keys on the picture and presses them, and is put away while somebody is talking", () => {
    const { chips, deck, pressed, stage } = build();
    deck.render(open, 0.1, { down: false, up: true }, null);
    expect(chips("deck-hot")).toEqual(["RClimb"]);
    expect(chips("deck-always")).toContain("SpaceJump");
    for (const chip of stage.querySelectorAll<HTMLButtonElement>(".chip"))
      chip.click();
    expect(pressed).toEqual([
      "lift 1",
      "gait 1",
      "jump",
      "gait 2",
      "gait 3",
      "power",
      "look",
      "bag",
      "pause",
    ]);
    const shell = stage.querySelector<HTMLElement>(".deck");
    deck.render({ ...open, talk: "home" }, 0.1, nowhere, null);
    expect(shell?.hidden).toBe(true);
    deck.render(null, 0.1, nowhere, null);
    expect(shell?.hidden).toBe(true);
    // A controller plugged in renames them all.
    const event = Object.assign(new Event("gamepadconnected"), {
      gamepad: { id: "Xbox Wireless Controller" },
    });
    window.dispatchEvent(event);
    deck.render(open, 0.1, { down: true, up: true }, null);
    expect(chips("deck-hot")).toEqual(["RTClimb", "LTClimb down"]);
    window.dispatchEvent(new Event("gamepaddisconnected"));
    deck.render(open, 0.1, { down: true, up: true }, null);
    expect(chips("deck-hot")[1]).toBe("FClimb down");
  });

  it("has the hero say what to do on waking, then the next step a letter at a time, once; and again to somebody lost, until they move", () => {
    const { chips, deck, stage } = build();
    const coach = stage.querySelector<HTMLElement>(".coach");
    const said = stage.querySelector(".coach-said");
    const out = (): string =>
      said?.querySelector("span > span")?.textContent ?? "";
    const wait = (day: DayState, seconds: number): void => {
      for (let k = 0; k < seconds * 10; k += 1)
        deck.render({ ...day, x: day.x + (k % 2) * 10 }, 0.1, nowhere, null);
    };
    deck.render(open, 0.1, nowhere, "Morning.");
    expect([coach?.hidden, said?.textContent]).toEqual([false, "Morning."]);
    expect(out()).toBe("Mor");
    deck.render(open, 0.1, nowhere, null);
    expect(said?.textContent).toContain("Rent is 100 DUN by nightfall");
    expect(out().length).toBeLessThan(8);
    wait(open, 5);
    expect(out()).toBe(said?.textContent);
    // Said, and heard, it is put away; and a step nobody has taken is said again after a while.
    wait(open, 10);
    expect(coach?.hidden).toBe(true);
    wait(open, 60);
    expect(coach?.hidden).toBe(false);
    wait(open, 20);
    expect(coach?.hidden).toBe(true);
    for (let k = 0; k < 100; k += 1) deck.render(open, 0.1, nowhere, null);
    expect(coach?.hidden).toBe(false);
    expect(chips("coach-keys")[0]).toBe("WASDFollow the arrows");
    deck.render({ ...open, x: open.x + 10 }, 0.1, nowhere, null);
    expect(coach?.hidden).toBe(true);
    // The next step, as soon as it is the next.
    deck.render({ ...open, done: ["speech"] }, 0.1, nowhere, null);
    expect(said?.textContent).toContain("Pearl");
    const wet = { ...open, x: island + 400, z: 16_500 };
    deck.render(wet, 0.1, nowhere, null);
    expect(said?.textContent).toMatch(/^Swimming/u);
    for (const [more, words] of [
      [{ level: 4 }, /roof/u],
      [{ level: 1 }, /wall/u],
      [{ level: 1, ride: "heli" as const }, /Flying/u],
    ] as const) {
      deck.render({ ...open, ...more }, 0.1, nowhere, null);
      expect(said?.textContent).toMatch(words);
    }
  });

  it("shows the hero's face beside their words once it can be drawn, and speaks each line in their voice", () => {
    // A pen that does whatever it is asked, and shows nothing.
    const pen = new Proxy({}, { get: () => () => undefined, set: () => true });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      pen as unknown as null,
    );
    const stage = document.createElement("div");
    const face = vi.fn(() => false);
    const speak = vi.fn();
    const deck = createDeck(stage, handsOf().hands, face, speak);
    const portrait = (): boolean | undefined =>
      stage.querySelector<HTMLElement>(".coach-face")?.hidden;
    deck.render(open, 0.1, nowhere, "Morning.");
    expect([portrait(), speak.mock.lastCall]).toEqual([
      true,
      ["Rally", "Morning."],
    ]);
    face.mockReturnValue(true);
    deck.render(open, 0.1, nowhere, null);
    expect(portrait()).toBe(false);
    deck.render({ ...open, done: ["speech"] }, 0.1, nowhere, null);
    expect([face.mock.calls.length, speak.mock.calls.length]).toEqual([2, 3]);
    vi.restoreAllMocks();
  });

  it("leaves the buttons to the thumbs on a touch screen, and tells them where to slide", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { chips, deck, stage } = build();
    for (let k = 0; k < 100; k += 1) deck.render(open, 0.1, nowhere, null);
    expect(chips("deck-always")).toEqual([]);
    expect(stage.querySelector(".coach-keys")?.textContent).toContain("thumb");
  });
});

describe("the round map", () => {
  afterEach(() => vi.restoreAllMocks());
  it("draws the streets about the hero, turns them the way they walk, and keeps the goal on its rim", () => {
    const arcs: (readonly [string, number, number, number])[] = [];
    const turns: number[] = [];
    const pen = {
      arc: (x: number, y: number, r: number) =>
        arcs.push([String(pen.fillStyle), x, y, r]),
      fillStyle: "",
      rotate: (by: number) => turns.push(by),
    };
    const surface = new Proxy(pen, {
      get: (on, name) =>
        name in on ? on[name as keyof typeof on] : () => undefined,
    });
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      surface as never,
    );
    const stage = document.createElement("div");
    const map = createMinimap(stage);
    const canvas = stage.querySelector("canvas");
    map.render(null);
    expect(canvas?.hidden).toBe(true);
    const thief = { ...open.cop, x: open.x + 500, z: open.z };
    map.render({ ...open, thief: null, tux: thief, tick: 40 } as DayState);
    expect(canvas?.hidden).toBe(false);
    const goal = arcs.filter(([tint]) => tint === "#ff3df2").at(-1);
    expect(
      Math.hypot((goal?.[1] ?? 0) - 128, (goal?.[2] ?? 0) - 128),
    ).toBeLessThan(118);
    expect(arcs.filter(([, , , r]) => r === 8).length).toBeGreaterThan(1);
    // A step to the east turns the arrow a quarter round; the same tick again draws nothing.
    map.render({ ...open, tick: 41, x: open.x + 20 });
    expect(turns.at(-1)).toBeCloseTo(Math.PI / 2);
    const drawn = turns.length;
    map.render({ ...open, tick: 41, x: open.x + 20 });
    expect(turns).toHaveLength(drawn);
  });
});

describe("the help for whoever is lost", () => {
  it("counts from the last thing done, and not while asked, carried or done for the day", () => {
    const idle = createIdle();
    idle.step(open, 1);
    expect(idle.step(open, 1)).toBe(1);
    expect(idle.step({ ...open, dir: 0 }, 1)).toBe(0);
    idle.step(open, 1);
    expect(idle.step({ ...open, talk: "home" }, 1)).toBe(0);
    expect(idle.step({ ...open, ended: true }, 1)).toBe(0);
    expect(idle.step(null, 1)).toBe(0);
  });

  it("is two arrows of light toward the goal, that fade and come again", () => {
    expect(glowAt(patience - 1)).toBe(0);
    expect(glowAt(patience + 2)).toBe(1);
    expect(glowAt(patience + 6)).toBe(0);
    expect(glowAt(patience * 2 + 2)).toBe(1);
    const arrows = buildArrows();
    const at = { x: 10, y: 0, z: 10 };
    arrows.show(at, { x: 5_000, z: 1_000 }, patience + 2, 1);
    expect(arrows.root.visible).toBe(true);
    // East of the hero: pointing along x.
    expect(arrows.root.rotation.y).toBeCloseTo(Math.PI / 2);
    expect(arrows.root.children).toHaveLength(2);
    arrows.show(at, null, patience + 2, 1);
    expect(arrows.root.visible).toBe(false);
    arrows.show(at, { x: 1_000, z: 1_000 }, 1, 1);
    expect(arrows.root.visible).toBe(false);
  });
});
