import { describe, expect, it } from "vitest";

import { noteFor } from "../src/page/hud.ts";
import {
  adorGallery,
  adorGround,
  adorMiddle,
  clerkLine,
  counterLine,
  escalators,
  gallery,
  laneAt,
  middles,
  outAlong,
  riseAt,
  type Sector,
} from "../src/rules/ador.ts";
import {
  adorSites,
  adorStores,
  counterOf,
  goods,
  pearlAt,
} from "../src/rules/ador-stores.ts";
import { bodyRadius, reach } from "../src/rules/constants.ts";
import { advance } from "../src/rules/day.ts";
import { units } from "../src/rules/move.ts";
import { openTo, spotNamed } from "../src/rules/places.ts";
import { venues } from "../src/rules/venues.ts";
import { onLand } from "../src/rules/world.ts";
import { createBot } from "./support/bot.ts";
import {
  downstairs,
  intoGalleryStore,
  intoStore,
  outOfStore,
  upstairs,
} from "./support/ador.ts";
import { refusal, started } from "./support/replay.ts";

const at = (dx: number, dz: number): readonly [number, number] => [
  adorMiddle.x + dx,
  adorMiddle.z + dz,
];
const ground = (dx: number, dz: number): boolean => {
  const [x, z] = at(dx, dz);
  return onLand(x, z) && adorGround(x, z);
};
const upper = (dx: number, dz: number): boolean => adorGallery(...at(dx, dz));

// Every cell a body can reach on one floor from a starting point, on a 20 centimetre grid round the hall.
function reachable(
  open: (dx: number, dz: number) => boolean,
  from: readonly [number, number],
): Set<string> {
  const seen = new Set([from.join()]);
  const queue = [from];
  while (queue.length > 0) {
    const [x, z] = queue.pop() ?? from;
    for (const [sx, sz] of [
      [20, 0],
      [-20, 0],
      [0, 20],
      [0, -20],
    ] as const) {
      const next = [x + sx, z + sz] as const;
      const key = next.join();
      if (seen.has(key) || Math.abs(next[0]) > 1_900 || next[1] > 2_400)
        continue;
      if (!open(...next)) continue;
      seen.add(key);
      queue.push(next);
    }
  }
  return seen;
}

describe("ADOR's hall", () => {
  it("stands on the mall's own middle, cut into the compass's eight sectors", () => {
    expect(venues.find((venue) => venue.kind === "store")?.middle).toEqual(
      adorMiddle,
    );
    middles.forEach((unit, index) => expect(unit).toEqual(units[index * 2]));
  });

  it("keeps feet out of the walls, the glass beside each doorway, the displays, the counters and the guide desk", () => {
    expect(ground(0, 1_500)).toBe(true);
    expect(ground(0, 0)).toBe(true);
    // East: GLOW & CO's doorway is open, the glass beside it is not; in past the displays, up to the counter and no further.
    expect(ground(970, 0)).toBe(true);
    expect(ground(970, 250)).toBe(false);
    expect(ground(1_100, 0)).toBe(true);
    expect(ground(1_230, 320)).toBe(false);
    expect(ground(counterLine - bodyRadius - 1, 0)).toBe(true);
    expect(ground(counterLine, 0)).toBe(false);
    // The glass wall between it and THREADS, the guide desk, and the plaza outside, where the hall asks nothing.
    const [wx, wz] = [
      Math.trunc((946 * 1_300) / 1_024),
      Math.trunc((392 * 1_300) / 1_024),
    ];
    expect(ground(wx, wz)).toBe(false);
    expect(ground(0, -600)).toBe(false);
    expect(adorGround(adorMiddle.x + 3_000, adorMiddle.z)).toBe(true);
    expect(adorGallery(adorMiddle.x + 3_000, adorMiddle.z)).toBe(false);
  });

  it("lets every store's counter and Pearl be reached on foot, on its own floor", () => {
    const below = reachable(ground, [0, 1_500]);
    const above = reachable(upper, [-495, -560]);
    const near = (cells: Set<string>, spot: { x: number; z: number }) =>
      [...cells].some((key) => {
        const [x, z] = key.split(",").map(Number);
        return (
          Math.max(
            Math.abs(adorMiddle.x + (x ?? 0) - spot.x),
            Math.abs(adorMiddle.z + (z ?? 0) - spot.z),
          ) <= reach
        );
      });
    for (const store of adorStores) {
      const spot = spotNamed(counterOf(store));
      if (spot === undefined) throw new Error(store.id);
      expect(
        near(store.floor === gallery ? above : below, spot),
        store.id,
      ).toBe(true);
    }
    expect(near(below, pearlAt)).toBe(true);
    // The gallery's rail keeps feet out of the atrium's open middle.
    expect(upper(0, 0)).toBe(false);
    expect(upper(0, -750)).toBe(true);
  });
});

describe("ADOR's escalators", () => {
  const foot = escalators[0] ?? { up: true, x: 0 };
  const down = escalators[1] ?? { up: false, x: 0 };

  it("carry a hero who stands still up the west one to the gallery, and down the east one to the atrium", () => {
    const [x, z] = at(foot.x, 200);
    const start = { ...started(2, 7, 2), floor: 0, tick: 900, x, z };
    expect(laneAt(x, z)).toEqual(foot);
    expect(riseAt(x, z)).toBe(18);
    const up = advance(start, 1_200);
    expect(up.floor).toBe(gallery);
    expect(up.z - adorMiddle.z).toBeLessThan(-520);
    expect(riseAt(up.x, up.z)).toBe(null);
    const [dx, dz] = at(down.x, -500);
    const coming = advance({ ...up, x: dx, z: dz }, 1_500);
    expect(coming.floor).toBe(0);
    expect(coming.z - adorMiddle.z).toBeGreaterThan(250);
    // Not on foot, the steps carry nobody.
    const parked = { ...start, ride: "car" as const };
    expect(advance(parked, 930).z).toBe(z);
  });

  it("are walked up and down by the bot, with the note telling which way", () => {
    const bot = createBot(5, 7, 2);
    upstairs(bot);
    expect(bot.here().floor).toBe(gallery);
    expect(noteFor(bot.here())).toContain("gallery");
    downstairs(bot);
    expect(bot.here().floor).toBe(0);
    const [x, z] = at(foot.x, 0);
    expect(noteFor({ ...bot.here(), x, z })).toContain("escalator up");
  });
});

describe("ADOR's stores", () => {
  it("sell at their counters, once a good a day, and only with the DUN for it", () => {
    const bot = createBot(5, 7, 2);
    intoStore(bot, 0);
    bot.act();
    expect(bot.state().talk).toBe("ador-glow");
    const before = bot.state().pocket;
    bot.pick(0);
    expect(bot.state().pocket).toBe(before - (goods.musk?.cost ?? 0));
    expect(
      refusal(bot.state(), "pick", { choice: 0, tick: bot.here().tick }),
    ).toBe("you bought one today");
    bot.pick(2);
    outOfStore(bot, 0);
    expect(bot.here().z).toBeGreaterThan(adorMiddle.z + 1_780);
    // Omi Omy's bar pours the spirit625 for the stage door, and a tonic.
    intoStore(bot, 7);
    bot.act();
    expect(bot.state().talk).toBe("omi-omy");
    bot.pick(1);
    expect(bot.state().fizz).toBeGreaterThan(0);
  });

  it("upstairs too, and the counter at GLOW & CO waits for Pearl on the first morning", () => {
    const bot = createBot(5, 7, 2);
    upstairs(bot);
    intoGalleryStore(bot);
    bot.act();
    expect(bot.state().talk).toBe("ador-games");
    bot.pick(0);
    expect(bot.state().done).toContain("mall-demo");
    const glow = adorSites.find((spot) => spot.id === "ador-glow");
    if (glow === undefined) throw new Error("no GLOW & CO");
    const morning = { ...started(5, 7, 1), floor: 0 };
    expect(openTo(glow, morning)).toBe(false);
    expect(openTo(glow, { ...morning, done: ["wallet-returned"] })).toBe(true);
    const broke = { ...started(5, 7, 2), pocket: 0, talk: "ador-glow" };
    expect(refusal(broke, "pick", { choice: 0, tick: broke.tick })).toBe(
      "not enough DUN",
    );
  });

  it("stand where the hall says, every good priced and every store selling", () => {
    for (const store of adorStores) {
      const spot = spotNamed(counterOf(store));
      expect(spot).toMatchObject({
        ...outAlong(store.sector as Sector, clerkLine),
      });
      for (const good of store.goods)
        expect(goods[good]?.cost).toBeGreaterThan(0);
    }
  });
});
