import { describe, expect, it } from "vitest";

import {
  airport,
  causeway,
  heliport,
  onAirport,
  runway,
} from "../src/rules/airport.ts";
import { spotNamed } from "../src/rules/places.ts";
import { venues } from "../src/rules/venues.ts";
import {
  helipad,
  hoverable,
  onLand,
  onStreet,
  onWater,
} from "../src/rules/world.ts";
import { buildAirport, flightAt } from "../src/view/airport.ts";
import { createBot } from "./support/bot.ts";

describe("Nakasato Airport", () => {
  it("is land for feet and wheels off the east shore, joined by its causeway, and boats keep off it", () => {
    const middle = {
      x: (airport.x0 + airport.x1) / 2,
      z: (airport.z0 + airport.z1) / 2,
    };
    expect([
      onAirport(middle.x, middle.z),
      onStreet(middle.x, middle.z),
      onLand(middle.x, middle.z),
    ]).toEqual([true, true, true]);
    expect(onAirport(36_500, (causeway.z0 + causeway.z1) / 2)).toBe(true);
    expect(onAirport(36_500, causeway.z0 + 10)).toBe(false);
    expect([
      onWater(middle.x, middle.z),
      onWater(36_500, 12_800),
      onWater(40_600, middle.z),
    ]).toEqual([false, true, true]);
    expect(hoverable(middle.x, middle.z)).toBe(true);
  });

  it("keeps the helicopter at its heliport, not in front of ADOR", () => {
    const stand = spotNamed("ride-heli");
    const ador = venues.find((venue) => venue.kind === "store");
    expect([stand?.x, stand?.z]).toEqual([heliport.x, heliport.z]);
    expect(helipad).toEqual(heliport);
    expect(Math.abs((stand?.x ?? 0) - (ador?.middle.x ?? 0))).toBeGreaterThan(
      10_000,
    );
  });

  it("walks out over the causeway to the desk, which sells a sightseeing flight", () => {
    const bot = createBot(1, 7, 3);
    const before = bot.state().pocket;
    bot.use("airport-desk");
    expect(bot.state().talk).toBe("do-flight");
    bot.pick(0);
    expect([
      before - bot.state().pocket,
      bot.state().done.includes("did-flight"),
    ]).toEqual([400, true]);
    bot.use("ride-heli");
    expect(bot.state().ride).toBe("heli");
  });

  it("flies one jet in, rolls it out and lifts it off again, round and round", () => {
    const [start, end] = [runway.z0 / 100, runway.z1 / 100];
    const [inbound, high] = flightAt(0, start, end);
    expect(inbound).toBeGreaterThan(end);
    expect(high).toBeGreaterThan(20);
    expect(flightAt(17, start, end)).toEqual([start + 70, 0]);
    const [leaving, climbing] = flightAt(29.5, start, end);
    expect(leaving).toBeLessThan(start);
    expect(climbing).toBeGreaterThan(10);
    const field = buildAirport();
    const jet = field.root.getObjectByName("airport-jet");
    field.show(17);
    expect([jet?.visible, jet?.position.y]).toEqual([true, 0]);
    field.show(33);
    expect(jet?.visible).toBe(false);
    const beacon = field.root.getObjectByName("tower-beacon");
    field.show(1);
    const turned = beacon?.rotation.y;
    field.show(2);
    expect(beacon?.rotation.y).not.toBe(turned);
  });
});
