import { describe, expect, it } from "vitest";

import { clipFor } from "../src/page/clips.ts";
import { afterDay, freshProgress } from "../src/progress.ts";
import { goalFor, talkOf } from "../src/page/words.ts";
import { createRig } from "../src/view/camera.ts";
import { roomFor } from "../src/view/shot.ts";
import { questAt } from "../src/quest.ts";
import { aboardFloor, moonPad, visionTicks } from "../src/rules/constants.ts";
import { advance } from "../src/rules/day.ts";
import {
  beams,
  beamWait,
  invading,
  invasionTick,
  settled,
  tradeTimes,
} from "../src/rules/invasion.ts";
import { priceAt } from "../src/rules/market.ts";
import { spots, type Spot } from "../src/rules/places.ts";
import { counter } from "../src/rules/counters.ts";
import type { Draft } from "../src/rules/types.ts";
import { createBot } from "./support/bot.ts";
import { meet } from "./support/sky.ts";
import { refusal, started } from "./support/replay.ts";

const counterOf = (node: string): Spot => {
  const found = spots.find(
    (spot) => spot.kind === "talk" && spot.node === node,
  );
  if (found === undefined) throw new Error(`no ${node}`);
  return found;
};
const beam = beams[0] ?? { x: 0, z: 0 };
// A second-day bot that walks into the first beam once the saucers are down and stands there long enough to be taken up.
const intoBeam = (gifts: readonly ("hardware" | "pizza")[], bag = false) => {
  const bot = createBot(3, 7, 3);
  for (const kind of gifts) {
    bot.use(counterOf(`shop-${kind}`).id);
    bot.pick(0);
    bot.pick(1);
  }
  if (bag) {
    bot.use("chart");
    bot.pick(0);
    bot.pick(3);
  }
  if (bot.here().tick < invasionTick) bot.skipTo(invasionTick);
  bot.go(beam.x, beam.z);
  bot.wait(beamWait + 2);
  meet(bot);
  return bot;
};

describe("aboard a saucer", () => {
  it("lets the hero walk off every way from where the beam left them, talk, look round and walk on, round what stands there", () => {
    const bot = createBot(3, 7, 3);
    bot.skipTo(invasionTick);
    bot.go(beam.x, beam.z);
    bot.wait(beamWait + 2);
    const up = bot.here();
    expect([up.floor, up.talk, up.x, up.z]).toEqual([
      aboardFloor,
      null,
      beam.x,
      beam.z,
    ]);
    for (let dir = 0; dir < 16; dir += 1) {
      const gone = advance({ ...up, dir }, up.tick + 120);
      expect(
        Math.hypot(gone.x - beam.x, gone.z - beam.z),
        String(dir),
      ).toBeGreaterThan(480);
      // Never onto the podium.
      expect(
        Math.hypot(gone.x - beam.x, gone.z - beam.z + 700),
      ).toBeGreaterThan(140);
    }
    // The way shown is on the deck: the pad down for empty hands, the envoy for full ones.
    expect(questAt(up)).toEqual({ x: beam.x - 700, z: beam.z + 300 });
    expect(questAt({ ...up, bag: 5 })).toEqual({ x: beam.x, z: beam.z - 700 });
    expect(goalFor(up)).toContain("aboard");
    expect(goalFor({ ...up, bag: 5 })).toContain("envoy");
    meet(bot);
    expect(talkOf(bot.here())?.answers).toHaveLength(4);
    bot.pick(3);
    expect([bot.here().talk, bot.here().ended, bot.here().floor]).toEqual([
      null,
      false,
      aboardFloor,
    ]);
  });
  it("cuts the camera onto the deck, and keeps it under the dome", () => {
    const rig = createRig();
    const day = started(3, 7, 3);
    const at = { heading: 0, x: beam.x / 100, y: 0, z: beam.z / 100 };
    rig.aim("follow", at, 0.03, false, roomFor(day, 1));
    const deck = { ...day, floor: aboardFloor, x: beam.x, z: beam.z };
    rig.aim("follow", { ...at, y: 25 }, 0.03, false, roomFor(deck, 1));
    expect(rig.pose().from[1]).toBeGreaterThan(26);
    // At the rim, the camera does not go out through the glass.
    const rim = { ...deck, z: beam.z + 1_100 };
    const edge = { ...at, y: 25, z: rim.z / 100 };
    for (let k = 0; k < 90; k += 1)
      rig.aim("follow", edge, 0.03, false, roomFor(rim, 1));
    const [x, , z] = rig.pose().from;
    expect(Math.hypot(x - at.x, z - at.z)).toBeLessThan(11.6);
  });
});

describe("the saucers", () => {
  it("come down on the second story day a quarter of the way in, and point the way to the gifts and then a beam", () => {
    const morning = started(3, 7, 3);
    expect(invading(morning)).toBe(false);
    const down = advance(morning, invasionTick);
    expect(invading(down)).toBe(true);
    expect(invading(advance(started(3, 7, 4), invasionTick))).toBe(false);
    const hardware = counterOf("shop-hardware");
    const pizza = counterOf("shop-pizza");
    expect(questAt(down)).toMatchObject({ x: hardware.x, z: hardware.z });
    const glowing = { ...down, done: [...down.done, "item-glow"] };
    expect(questAt(glowing)).toMatchObject({ x: pizza.x, z: pizza.z });
    const ready = { ...glowing, done: [...glowing.done, "item-pizza"] };
    expect(beams).toContainEqual(questAt(ready));
    expect(beams).toContainEqual(questAt({ ...down, bag: 100 }));
    expect(clipFor(morning, down, new Set())?.title).toBe("THEY ARE HERE");
  });

  it("take a hero up whatever they bring, to walk the deck; going quietly ends the day on the moon, and the story starts again", () => {
    const bot = intoBeam([]);
    const up = bot.here();
    expect([up.ended, up.floor, up.talk]).toEqual([
      false,
      aboardFloor,
      "abduction",
    ]);
    // About the deck, stopped by its rim and by the stall's counter.
    const free = { ...up, talk: null, x: beam.x, z: beam.z };
    const west = advance({ ...free, dir: 8 }, free.tick + 60);
    expect(west.x).toBeLessThan(beam.x - 400);
    const rim = advance({ ...free, dir: 8 }, free.tick + 400);
    expect(rim.x).toBeGreaterThan(beam.x - 1_300);
    const stall = advance(
      { ...free, dir: 0, z: beam.z + 300 },
      free.tick + 400,
    );
    expect(stall.x).toBeLessThan(beam.x + 700);
    bot.pick(2);
    const day = bot.here();
    expect([day.ended, day.cause, day.x, day.z, day.gait]).toEqual([
      true,
      "abducted",
      moonPad.x,
      moonPad.z,
      3,
    ]);
    const before = { ...day, cause: null, ended: false };
    expect(clipFor(before, day, new Set())?.title).toBe("TAKEN UP");
    const { progress } = afterDay({ ...freshProgress, day: 2, wish: 3 }, day);
    expect([progress.day, progress.wish]).toEqual([1, 0]);
  });

  it("leave alone a hero walking through a beam, or riding through, or standing there a moment too short", () => {
    const down = advance(started(3, 7, 3), invasionTick);
    const standing = { ...down, dir: -1, x: beam.x, z: beam.z };
    const walking = advance({ ...standing, dir: 0 }, invasionTick + 3);
    expect([walking.ended, walking.beamed]).toEqual([false, 0]);
    const riding = advance(
      { ...standing, ride: "bike" },
      invasionTick + beamWait * 2,
    );
    expect([riding.ended, riding.talk]).toEqual([false, null]);
    const brief = advance(standing, invasionTick + beamWait - 2);
    expect([brief.ended, brief.beamed]).toEqual([false, beamWait - 2]);
  });

  it("make peace with glow sticks and pizza: standing, frost vision and the saucers going home", () => {
    const bot = intoBeam(["hardware", "pizza"]);
    const aboard = bot.here();
    expect(aboard.talk).toBe("abduction");
    expect(refusal(aboard, "pick", { choice: 1, tick: aboard.tick })).toBe(
      "you have no meme coins to show",
    );
    bot.pick(0);
    const after = bot.here();
    expect([after.talk, after.ended, settled(after), invading(after)]).toEqual([
      null,
      false,
      true,
      false,
    ]);
    expect(after.rep).toBe(aboard.rep + 100);
    expect(after.vision).toBeGreaterThanOrEqual(2 * visionTicks);
    expect(clipFor(aboard, after, new Set())?.title).toBe("FIRST CONTACT");
  });

  it("trade a bag of meme coins for more than the market pays, or go quietly", () => {
    const bot = intoBeam([], true);
    const aboard = bot.here();
    expect([aboard.talk, aboard.bag > 0]).toEqual(["abduction", true]);
    expect(refusal(aboard, "pick", { choice: 0, tick: aboard.tick })).toBe(
      "you need glow sticks and a pizza",
    );
    bot.pick(1);
    const traded = bot.here();
    const value = Math.floor(
      (aboard.bag *
        priceAt(aboard.seed, aboard.day, aboard.tick) *
        tradeTimes) /
        100,
    );
    expect(traded.pocket).toBe(aboard.pocket + value);
    expect([traded.bag, traded.done.includes("traded")]).toEqual([0, true]);
    const quiet = intoBeam([], true);
    quiet.pick(2);
    expect(quiet.here().cause).toBe("abducted");
  });

  it("are left for the shops on other days: a gift is marked once however often it is bought", () => {
    const day: Draft = { ...started(3, 7, 1), pocket: 100 };
    expect([counter(day, "pizza"), counter(day, "pizza")]).toEqual([
      null,
      null,
    ]);
    expect(day.done.filter((id) => id === "item-pizza")).toHaveLength(1);
    expect(invading({ ...day, tick: invasionTick })).toBe(false);
  });
});
