// @vitest-environment jsdom
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { breathAt, flowDays, perDay } from "../src/rules/road/flow.ts";
import { phase } from "../src/rules/road/types.ts";
import { gateWords, storeWords } from "../src/ui/feed-words.ts";
import { tips, townWords } from "../src/ui/town-words.ts";
import { words } from "../src/ui/words.ts";
import { driveApp, flush, type Driven } from "./support/app-driver.ts";
import { installFakeCanvas } from "./support/fake-canvas.ts";

// The hometown walked through the app, as a player does: round the ring with the stick, a neighbour's word, a store's counter (ordered
// from by number), the park's stones, the TV and the bed at home, the hint that walks the player on, and six days of calm meditation
// that earn Flow State.

let remove = (): void => undefined;
beforeAll(() => {
  remove = installFakeCanvas(window);
});
afterAll(() => remove());

const right = 0;
const up = 2;
const left = 4;
const down = 6;
const shown = (driven: Driven, selector: string): string => {
  const found = driven.ui.querySelector<HTMLElement>(selector);
  return found === null || found.hidden ? "" : (found.textContent ?? "");
};
const at =
  (driven: Driven, label: string): (() => boolean) =>
  () =>
    driven.prompt().startsWith(label);

async function onTheRoad(seed: number): Promise<Driven> {
  const driven = driveApp(null, seed);
  driven.title();
  driven.click(words.road);
  driven.run(1);
  driven.click(gateWords.pick);
  driven.run(1);
  driven.click(words.choose);
  await flush();
  driven.run(2);
  expect(driven.road?.phase).toBe(phase.story);
  return driven;
}

// Sits at the park's stones and breathes with the circle, pressing on every breath's turn, until the meditation is over.
function meditate(driven: Driven): void {
  expect(driven.hold(right, at(driven, townWords.meditate))).toBe(true);
  expect(driven.use()).toBe(true);
  driven.run(1, 1 / 15);
  expect(driven.road?.phase).toBe(phase.meditate);
  for (
    let frame = 0;
    frame < 400 && driven.road?.phase === phase.meditate;
    frame += 1
  ) {
    const drill = driven.road.drill;
    if (drill !== null && Math.abs(drill.tick - breathAt(drill.at)) <= 6)
      driven.app.press(0);
    driven.run(1, 1 / 15);
  }
  driven.run(1);
}

// Home, past the TV to the bed, and to sleep.
function sleepAtHome(driven: Driven): void {
  expect(driven.hold(left, at(driven, townWords.goHome))).toBe(true);
  driven.use();
  driven.run(1);
  expect(driven.hold(up, at(driven, townWords.tv), 30)).toBe(true);
  driven.use();
  expect(shown(driven, ".speech")).toBe(townWords.tvLine);
  expect(driven.hold(left, at(driven, townWords.sleep), 30)).toBe(true);
  driven.use();
  driven.run(1);
}
// Out of the front door again.
const out = (driven: Driven): boolean =>
  driven.hold(down, at(driven, townWords.goHome), 40);

describe("walking the hometown", () => {
  it("walks round the ring to a neighbour and into a store, and orders at its counter by number", async () => {
    const driven = await onTheRoad(5);
    expect(driven.mode).toBe("walk");
    expect(driven.prompt()).toBe(townWords.goHome);
    expect(shown(driven, ".arrival")).not.toBe("");
    const cafe = `${townWords.enter} ${storeWords[0]?.[0] ?? ""}`;
    expect(driven.hold(right, at(driven, cafe))).toBe(true);
    expect(driven.hold(right, at(driven, townWords.talk))).toBe(true);
    expect(shown(driven, ".speech")).not.toBe("");
    driven.use();
    expect(shown(driven, ".speech")).toContain(tips[0] ?? "");
    expect(driven.hold(left, at(driven, cafe))).toBe(true);
    driven.use();
    driven.run(1);
    expect(driven.road?.phase).toBe(phase.shop);
    expect(driven.prompt()).toBe(townWords.out);
    driven.use();
    driven.run(1);
    expect(driven.prompt()).toBe(cafe);
    driven.use();
    driven.run(1);
    driven.hold(up, () => false, 14);
    expect(driven.hold(right, at(driven, townWords.counter), 30)).toBe(true);
    driven.use();
    driven.run(1);
    expect(driven.mode).toBe("off");
    const dun = driven.road?.dun ?? 0;
    driven.app.key("1");
    driven.run(1);
    expect(driven.road?.dun).toBeLessThan(dun);
    driven.app.key("back");
    driven.run(1);
    expect(driven.mode).toBe("walk");
    driven.use();
    driven.run(1);
    expect(driven.click(townWords.done)).toBe(true);
    driven.run(1);
    expect(driven.hold(down, at(driven, cafe), 60)).toBe(true);
  });

  it("walks on to the next gym from the hint or G, stops when the stick moves, and stands still while paused", async () => {
    const driven = await onTheRoad(6);
    const where = (): string => `${driven.road?.phase ?? 0}`;
    const hint = driven.ui.querySelector<HTMLButtonElement>(".explore .next");
    expect(hint?.textContent).toMatch(/G$/);
    hint?.click();
    driven.run(6);
    driven.stick = right;
    driven.run(1);
    driven.stick = 8;
    driven.paused = true;
    const before = driven.ui.textContent;
    driven.app.key("go");
    driven.run(20);
    expect(driven.prompt()).toBe("");
    expect(driven.ui.textContent).toBe(before);
    driven.paused = false;
    driven.app.key("go");
    expect(driven.hold(8, at(driven, townWords.trainAt))).toBe(true);
    driven.use();
    driven.run(1);
    expect(where()).toBe(`${phase.drill}`);
  });

  it("meditates in the park three times a day, sleeps at home, and earns Flow State after six days", async () => {
    const driven = await onTheRoad(8);
    meditate(driven);
    expect(driven.road?.calm).toBe(1);
    expect(shown(driven, ".arrival")).toContain(townWords.calm);
    sleepAtHome(driven);
    expect(driven.road?.day).toBe(2);
    expect(shown(driven, ".arrival")).toContain(townWords.streakLost);
    for (let day = 0; day < flowDays; day += 1) {
      expect(out(driven)).toBe(true);
      for (let time = 0; time < perDay; time += 1) meditate(driven);
      expect(shown(driven, ".explore .use")).toBe(townWords.rested);
      expect(driven.use()).toBe(false);
      sleepAtHome(driven);
    }
    expect(driven.road?.flow).toBe(1);
    expect(shown(driven, ".arrival")).toContain(townWords.flowEarned);
    expect(shown(driven, ".days")).toContain(townWords.flowReady);
  }, 120_000);
});
