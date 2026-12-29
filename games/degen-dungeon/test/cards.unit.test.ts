// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { registered } from "../src/card/fine-print.ts";
import { issue } from "../src/card/issue.ts";
import { boastOf, paintCard, type CardFacts } from "../src/card/paint.ts";
import { entryOf, numberOf } from "../src/card/register.ts";
import { fileName, saveCard, shareCard } from "../src/page/card-pass.ts";
import { createDealer } from "../src/page/deal.ts";
import { emblems } from "../src/page/emblems.ts";
import { kerbAt, kerbFacing, kerbside } from "../src/rules/kerbs.ts";
import { boasts, cardWords } from "../src/script/cards.ts";

// A drawing surface that takes every call and keeps what was written.
function fakePen(): { pen: CanvasRenderingContext2D; texts: string[] } {
  const texts: string[] = [];
  const gradient = { addColorStop: (): void => undefined };
  const target: Record<string | symbol, unknown> = {
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    fillText: (text: string) => texts.push(text),
    measureText: (text: string) => ({ width: text.length * 14 }),
  };
  const pen = new Proxy(target, {
    get: (held, key) => (key in held ? held[key] : () => undefined),
    set: (held, key, value) => {
      held[key] = value;
      return true;
    },
  });
  return { pen: pen as unknown as CanvasRenderingContext2D, texts };
}
const facts: CardFacts = {
  day: 3,
  emblem: emblems.moon,
  hero: "Rally",
  how: "Walk aboard a saucer and make friends.",
  metal: "iris",
  pocket: 1_234,
  times: 2,
  title: "Close encounter",
};
const entry = {
  card: 7,
  copy: 3,
  day: 3,
  device: 200,
  hero: 7,
  kind: 1,
  made: 123_456,
  score: 1_234,
  session: 999,
  times: 2,
};

describe("the share cards", () => {
  let texts: string[] = [];
  beforeEach(() => {
    const made = fakePen();
    texts = made.texts;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      made.pen as never,
    );
    vi.spyOn(HTMLCanvasElement.prototype, "toDataURL").mockReturnValue(
      "data:image/png;base64,AA==",
    );
    vi.stubGlobal("Path2D", class {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("number every copy in a register that reads back only what it made", () => {
    const number = numberOf(entry);
    expect(number).toMatch(/^([0-9A-Z]{4} ){7}[0-9A-Z]{4}$/u);
    expect(entryOf(number)).toEqual({ ...entry, version: 1 });
    expect(entryOf(number.toLowerCase().replaceAll(" ", "-"))).toEqual({
      ...entry,
      version: 1,
    });
    expect(numberOf({ ...entry, copy: 4 })).not.toBe(number);
    expect(entryOf("not a number")).toBeNull();
    const wrong = `${number.slice(0, -1)}${number.endsWith("Z") ? "Y" : "Z"}`;
    expect(entryOf(wrong)).toBeNull();
    expect(entryOf("U".repeat(32))).toBeNull();
    const a = issue({ card: 1, day: 1, hero: 0, score: 0, times: 1 });
    const b = issue({ card: 1, day: 1, hero: 0, score: 0, times: 1 });
    expect(a).not.toBe(b);
    expect(entryOf(a)?.kind).toBe(3);
  });

  it("paint the badge, the hero's boast, how the day stood and the address, with the fine print under the picture", () => {
    const canvas = document.createElement("canvas");
    const photo = document.createElement("canvas");
    photo.width = 640;
    photo.height = 360;
    paintCard(canvas, facts, photo);
    expect([canvas.width, canvas.height]).toEqual([1_000, 1_400]);
    expect(texts).toEqual(
      expect.arrayContaining([
        "DEGEN DUNGEON 1",
        "IRIS · NAKASATO",
        "Rally",
        "3",
        "1234",
        "×2",
      ]),
    );
    expect(texts.some((text) => text.includes("signet.frostfun.app"))).toBe(
      true,
    );
    expect(boasts).toContain(boastOf(facts.title));
    const copy = registered(
      document.createElement("canvas"),
      canvas,
      numberOf(entry),
      "iris",
    );
    expect(copy).not.toBe(canvas);
    expect(texts).toContain(numberOf(entry));
    // A number the game never made is not printed.
    expect(
      registered(document.createElement("canvas"), canvas, "nonsense", "gold"),
    ).toBe(canvas);
  });

  it("are saved by a link and shared by the phone's own sheet, and say when the frame allows neither", async () => {
    const number = numberOf(entry);
    expect(fileName("Close encounter", number)).toBe(
      `degen-dungeon-close-encounter-${number.slice(0, 9).replace(" ", "")}.png`,
    );
    const clicked = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    expect(
      saveCard("data:image/png;base64,AA==", "Close encounter", number),
    ).toBe("saved");
    expect(clicked).toHaveBeenCalled();
    const canvas = document.createElement("canvas");
    vi.spyOn(canvas, "toBlob").mockImplementation((done) =>
      done(new Blob(["x"])),
    );
    expect(await shareCard(canvas, "Close encounter", number)).toBe("blocked");
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { ...navigator, canShare: () => true, share });
    expect(await shareCard(canvas, "Close encounter", number)).toBe("shared");
    share.mockRejectedValueOnce(new DOMException("no", "AbortError"));
    expect(await shareCard(canvas, "Close encounter", number)).toBe("closed");
    share.mockRejectedValueOnce(new DOMException("no", "NotAllowedError"));
    expect(await shareCard(canvas, "Close encounter", number)).toBe("blocked");
    const empty = document.createElement("canvas");
    vi.spyOn(empty, "toBlob").mockImplementation((done) => done(null));
    expect(await shareCard(empty, "Close encounter", number)).toBe("blocked");
  });

  it("hold the run still under a card held up, take Enter and Escape for it, and say how each passing on went", async () => {
    vi.useFakeTimers();
    const stage = document.createElement("div");
    document.body.replaceChildren(stage);
    const dealer = createDealer(stage);
    const done = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(
      () => undefined,
    );
    dealer.deal({ ...facts, card: 3, kicker: "New badge", who: 7 }, null, done);
    expect(dealer.holding()).toBe(true);
    const key = (name: string, on: EventTarget = document): KeyboardEvent => {
      const event = new KeyboardEvent("keydown", {
        bubbles: true,
        cancelable: true,
        key: name,
      });
      on.dispatchEvent(event);
      return event;
    };
    // Too soon: nothing counts, and the game's keys are kept from it.
    expect(key("Enter").defaultPrevented).toBe(true);
    expect(dealer.holding()).toBe(true);
    expect(key("ArrowLeft").defaultPrevented).toBe(true);
    vi.advanceTimersByTime(1_000);
    const save = stage.querySelector<HTMLButtonElement>(".deal-save");
    const before = stage.querySelector("img")?.alt;
    save?.click();
    expect(stage.querySelector(".deal-said")?.textContent).toBe(
      cardWords.copied,
    );
    expect(stage.querySelector("img")?.alt).not.toBe(before);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((made) =>
      made(new Blob(["x"])),
    );
    stage.querySelector<HTMLButtonElement>(".deal-share")?.click();
    await vi.waitFor(() =>
      expect(stage.querySelector(".deal-said")?.textContent).toBe(
        "Press and hold the card to save or share it from here.",
      ),
    );
    // Space on a button is the button's own.
    expect(key(" ", save ?? document).defaultPrevented).toBe(false);
    key("Escape");
    expect([dealer.holding(), done.mock.calls]).toEqual([false, [[false]]]);
    vi.advanceTimersByTime(500);
    expect(stage.querySelector(".deal")).toBeNull();
    key("Enter");
    dealer.deal(
      { ...facts, card: 3, kicker: "Done again ×2", who: 7 },
      null,
      done,
    );
    vi.advanceTimersByTime(1_000);
    key("Enter");
    expect(done.mock.calls.at(-1)).toEqual([false]);
    vi.useRealTimers();
  });
});

describe("the kerbs", () => {
  it("move a thing on a street to its nearer pavement, facing the street, and leave crossings and lots alone", () => {
    expect(kerbside({ x: 17_000, z: 18_000 })).toEqual({
      x: 17_000,
      z: 18_700,
    });
    expect(kerbside({ x: 17_000, z: 17_500 })).toEqual({
      x: 17_000,
      z: 17_300,
    });
    expect(kerbside({ x: 3_000, z: 12_000 })).toEqual({ x: 3_000, z: 12_500 });
    expect(kerbside({ x: 3_000, z: 11_800 })).toEqual({ x: 3_000, z: 11_500 });
    expect(kerbside({ x: 18_000, z: 18_000 })).toEqual({
      x: 18_000,
      z: 18_000,
    });
    expect(kerbside({ x: 15_000, z: 15_000 })).toEqual({
      x: 15_000,
      z: 15_000,
    });
    expect(kerbAt(4, -1_000, 0)).toEqual({ x: 17_000, z: 18_700 });
    expect(kerbFacing({ x: 17_000, z: 18_700 })).toBe(12);
    expect(kerbFacing({ x: 17_000, z: 17_300 })).toBe(4);
    expect(kerbFacing({ x: 17_300, z: 15_000 })).toBe(0);
    expect(kerbFacing({ x: 18_700, z: 15_000 })).toBe(8);
    expect(kerbFacing({ x: 3_000, z: 12_500 })).toBe(12);
    expect(kerbFacing({ x: 18_000, z: 18_000 })).toBe(4);
  });
});
