import { maxWeeks, weeksPerSeason, weeksPerYear } from "./constants.ts";
import { lawsOf, type Laws } from "./directives.ts";
import { seasonTick } from "./economy.ts";
import { yearTick } from "./lineage.ts";
import { clamp } from "./people.ts";
import { here, living } from "./settlements.ts";
import { meetStandoff } from "./standoff.ts";
import type { World } from "./types.ts";
import { succeed } from "./wanderer.ts";

// The world simulation and the Time Jump. Every known settlement lives every season (its economy) and every year (its people), whether
// the wanderer is there or not; word of the wanderer's deeds travels to the places they are away from. Turning the wheel by a season, a
// year or a decade is only this, many times over, so a decade off-screen is the same decade the world would have lived on-screen.

// Word of the house reaches people who have never met the wanderer, in the places they have been away from a year or more.
function rumour(world: World, laws: Laws): void {
  const heard = clamp(
    Math.trunc(((world.fame + world.infamy) * laws.rumour) / 400),
    0,
    100,
  );
  const lean = clamp(
    Math.trunc(((world.fame - world.infamy) * laws.rumour) / 400),
    -40,
    40,
  );
  for (const place of world.known) {
    if (world.week - place.lastVisit < weeksPerYear) continue;
    for (const one of living(place)) {
      if (one.met) continue;
      one.heard = Math.max(one.heard, heard);
      one.trust = clamp(Math.trunc((one.trust + lean) / 2), -100, 100);
    }
  }
}

export function tickSeason(world: World): void {
  const laws = lawsOf(world);
  for (const place of world.known) seasonTick(world, place, laws);
  rumour(world, laws);
  if (world.week % weeksPerYear !== 0) return;
  for (const place of world.known) yearTick(world, place, laws);
}

// Lets `weeks` weeks pass. With `halt`, a standoff that starts at a season's turn stops the wheel there. Returns the weeks that passed.
export function advance(world: World, weeks: number, halt: boolean): number {
  let passed = 0;
  while (passed < weeks && !world.ended) {
    world.week += 1;
    passed += 1;
    if (world.week % weeksPerSeason === 0) {
      tickSeason(world);
      if (world.week >= world.wanderer.dies) {
        succeed(world, here(world)?.name ?? "");
        world.climb = { band: 0, peak: -1 };
        world.communion = null;
      }
      if (halt && meetStandoff(world)) break;
    }
    if (world.week >= maxWeeks) {
      world.ended = true;
      world.cause = "time";
    }
  }
  return passed;
}
