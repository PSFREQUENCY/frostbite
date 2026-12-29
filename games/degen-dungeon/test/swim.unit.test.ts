import { describe, expect, it } from "vitest";

import { causeway, heliport } from "../src/rules/airport.ts";
import { fogLine, island, sea, tunnel } from "../src/rules/constants.ts";
import { advance } from "../src/rules/day.ts";
import { haus } from "../src/rules/haus.ts";
import { paceOf } from "../src/rules/move.ts";
import { inWater, swimming, swims } from "../src/rules/swim.ts";
import { createAfloat } from "../src/view/afloat.ts";
import { surface, swimmer } from "../src/view/ground/sea.ts";
import { started } from "./support/replay.ts";

describe("swimming", () => {
  it("goes anywhere in the sea a boat does, short of the fog, and nowhere through a bridge's rail, a trunk or the tunnel", () => {
    expect(inWater(island + 400, 10_500)).toBe(true);
    expect(swims(island + sea + 1, 18_000)).toBe(false);
    expect(swims(5_000, fogLine)).toBe(false);
    expect(swims(18_000, 18_000)).toBe(false);
    expect(swims(island + 500, causeway.z0 - 30)).toBe(false);
    expect(swims(tunnel.x0 + 50, -200)).toBe(false);
    expect(swims(haus.x, haus.z)).toBe(false);
    expect(inWater(heliport.x, heliport.z)).toBe(false);
  });

  it("is slower than walking, starts at the shore's edge, and ends on whatever land is reached", () => {
    const day = { ...started(1, 7, 1), dir: 0, x: island - 100, z: 16_500 };
    const out = advance(day, day.tick + 40);
    expect(swimming(out)).toBe(true);
    expect(paceOf(out)).toBeLessThan(paceOf(day));
    // On across the channel, and up onto the airport's apron.
    const over = advance(out, out.tick + 300);
    expect([swimming(over), over.x > 37_000]).toEqual([false, true]);
    expect(swimming({ ...out, ride: "boat" })).toBe(false);
  });

  it("is shown let down onto the water and helped back out of it, the sea stirred round the hero", () => {
    const afloat = createAfloat();
    const wet = { ...started(1, 7, 1), dir: 0, x: island + 400, z: 16_500 };
    const place = { ground: 0, hold: null, x: 364, y: 0, z: 165 };
    const first = afloat.at(wet, place, 0.05);
    expect(first.wet).toBe(true);
    expect(first.y).toBeLessThan(0);
    expect(first.y).toBeGreaterThan(surface);
    for (let k = 0; k < 20; k += 1) afloat.at(wet, place, 0.05);
    expect(afloat.at(wet, place, 0.05).y).toBeCloseTo(surface);
    expect(swimmer.value.z).toBeGreaterThan(0.9);
    for (let k = 0; k < 40; k += 1)
      afloat.at({ ...wet, x: 30_000, z: 18_000 }, place, 0.05);
    expect(
      afloat.at({ ...wet, x: 30_000, z: 18_000 }, place, 0.05),
    ).toMatchObject({
      wet: false,
      y: 0,
    });
    expect(swimmer.value.z).toBeLessThan(0.05);
  });
});
