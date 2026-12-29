import { Color, Fog, Scene } from "three";
import { describe, expect, it } from "vitest";

import { invasionTick } from "../src/rules/invasion.ts";
import { buildSaucers } from "../src/view/saucers.ts";
import { buildWeatherFx } from "../src/view/weather-fx.ts";
import { started } from "./support/replay.ts";
import { slow } from "./support/slow.ts";

describe("the sky", () => {
  it(
    "brings the saucers down over their beams, sends each home once the hero has been aboard it, and parks the hero's own saucer",
    () => {
      const saucers = buildSaucers();
      const visible = () =>
        saucers.root.children.filter((child) => child.visible).length;
      const day = started(1, 7, 3);
      saucers.show(day, 0, false);
      expect(visible()).toBe(0);
      const down = { ...day, tick: invasionTick };
      saucers.show(down, 10, false);
      saucers.show(down, 15, false);
      // Four hovering, four beams with someone floating up each, eight circling in the alarm.
      expect(visible()).toBe(17);
      saucers.show(down, 15, true);
      expect(saucers.root.visible).toBe(false);
      const home = { ...down, done: [...down.done, "contact", "beamup-0"] };
      saucers.show(home, 16, false);
      expect(visible()).toBe(16);
      saucers.show(home, 30, false);
      expect(visible()).toBe(7);
      // A later day: the visitors come back without the circling fleet.
      const later = { ...started(1, 7, 5), tick: invasionTick };
      saucers.show(later, 40, false);
      saucers.show(later, 45, false);
      expect(visible()).toBe(9);
      // Thirteen beam-ups park a saucer on the Old Floe lawn, until it is flown.
      const mine = { ...later, beamups: 13 };
      saucers.show(mine, 46, false);
      expect(visible()).toBe(10);
      saucers.show({ ...mine, ride: "saucer" }, 47, false);
      expect(visible()).toBe(9);
    },
    slow,
  );

  it("snows, storms, blows and burns round the hero, and closes the fog in", () => {
    const sky = buildWeatherFx();
    const scene = new Scene();
    scene.fog = new Fog("#000000", 40, 900);
    scene.background = new Color("#000000");
    const flakes = sky.root.getObjectByName("flakes");
    sky.show("clear", 0, 0, 1, scene);
    expect(flakes?.visible).toBe(false);
    for (const weather of ["snow", "blizzard", "gale", "heat"] as const) {
      sky.show(weather, 5, 5, 2, scene);
      expect(flakes?.visible, weather).toBe(true);
    }
    sky.show("fog", 0, 0, 3, scene);
    expect(scene.fog instanceof Fog ? scene.fog.far : 0).toBe(45);
    expect(
      scene.background instanceof Color && scene.background.r,
    ).toBeGreaterThan(0.3);
    const flashes = Array.from({ length: 2000 }, (_, step) => {
      sky.show("storm", 0, 0, step * 0.05, scene);
      return sky.root.children.some(
        (child) => "intensity" in child && child.intensity === 2.4,
      );
    });
    expect(flashes.some(Boolean)).toBe(true);
    expect(flashes.every(Boolean)).toBe(false);
  });
});
