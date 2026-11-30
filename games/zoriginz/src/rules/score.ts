import { weeksPerYear } from "./constants.ts";
import type { World } from "./types.ts";

// Legacy: how much history a chronicle made. Echoes (what the world did in answer to the line's deeds) count most often; summits, the
// ages the Archons set, generations, years, places known, relics found, debts repaid, pupils risen, tunnel dug and raids turned away by
// it add to it. The parts a player could repeat for their own sake are capped, so a legacy is made by living, not by grinding one deed.
// One function, for the rules and the screen.
const bits = (value: number): number => {
  let count = 0;
  for (let rest = value; rest > 0; rest >>= 1) count += rest & 1;
  return count;
};

export interface LegacyParts {
  readonly ages: number;
  readonly echoes: number;
  readonly generations: number;
  readonly mended: number;
  readonly places: number;
  readonly pupils: number;
  readonly relics: number;
  readonly summits: number;
  readonly tunnels: number;
  readonly years: number;
}

export function legacyParts(world: World): LegacyParts {
  const c = world.counters;
  return {
    ages: bits(c.ages) * 250,
    echoes: Math.min(300, c.echoes) * 10,
    generations: (world.wanderer.generation - 1) * 80,
    mended: Math.min(10, c.mended) * 40,
    places: Math.min(40, c.visited) * 5,
    pupils: Math.min(10, c.pupils) * 40,
    relics: Math.min(5, c.relics) * 60,
    summits: bits(c.summits) * 150,
    tunnels: Math.min(24, c.dug) * 8 + Math.min(5, c.sheltered) * 40,
    years: Math.floor(world.week / weeksPerYear),
  };
}

export function legacyOf(world: World): number {
  const parts = legacyParts(world);
  return Object.values(parts).reduce((sum, part) => sum + part, 0);
}
