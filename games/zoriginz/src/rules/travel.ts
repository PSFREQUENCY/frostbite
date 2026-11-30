import { chunkKey, crossing, peakAt, terrainAt } from "./chunks.ts";
import { directions, maxExplored, peakNames, worldLimit } from "./constants.ts";
import { seasonOf } from "./economy.ts";
import { record } from "./ledger.ts";
import { enter } from "./settlements.ts";
import { flee, meetStandoff } from "./standoff.ts";
import type { World } from "./types.ts";
import { improve } from "./wanderer.ts";
import { advance } from "./world.ts";

// Walking the endless world, a chunk at a time in one of eight directions. Each crossing costs the land's weeks and provisions (more in
// winter, and warmth too, or on the crags); hunger and cold cost endurance instead. New land teaches navigation, rough land endurance.
// Walking into a settlement founds it the first time; a bandit leader who remembers the house may be waiting at the gate.
export function travel(world: World, dir: number): string | null {
  if (world.communion !== null) return "the Archon is speaking: answer it";
  if (world.climb.band > 0)
    return "climb down to the foot of the mountain first";
  const step = directions[dir];
  if (step === undefined) return "there is no such direction";
  const x = world.x + step[0];
  const y = world.y + step[1];
  if (Math.abs(x) > worldLimit || Math.abs(y) > worldLimit)
    return "the world ends here, for now";
  if (world.standoff >= 0) flee(world);
  const land = terrainAt(world.seed, x, y);
  const cost = crossing[land];
  const winter = seasonOf(world.week) === 3;
  world.x = x;
  world.y = y;
  world.heading = dir;
  const wanderer = world.wanderer;
  const eat = 1 + cost.extra + (winter ? 1 : 0);
  if (wanderer.provisions >= eat) wanderer.provisions -= eat;
  else {
    improve(world, "endurance", -2 * (eat - wanderer.provisions));
    wanderer.provisions = 0;
  }
  if (winter || land === "crags") {
    if (wanderer.warmth > 0) wanderer.warmth -= 1;
    else improve(world, "endurance", -1);
  }
  if (land === "hills" || land === "crags" || land === "marsh")
    improve(world, "endurance", 1);
  const key = chunkKey(x, y);
  if (!world.explored.includes(key)) {
    world.explored.push(key);
    if (world.explored.length > maxExplored) world.explored.shift();
    world.counters.walked += 1;
    if (world.counters.walked % 2 === 0) improve(world, "navigation", 1);
  }
  const peak = peakAt(world.seed, x, y);
  if (peak >= 0 && (world.counters.bases & (1 << peak)) === 0) {
    world.counters.bases |= 1 << peak;
    record(world, { kind: "base-camp", what: peakNames[peak] ?? "" });
  }
  const entered = enter(world);
  if (entered?.first === true)
    record(world, { kind: "arrive", place: entered.place.name });
  advance(world, cost.weeks, true);
  if (entered !== null) meetStandoff(world);
  return null;
}
