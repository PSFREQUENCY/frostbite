import { record } from "./ledger.ts";
import { here } from "./settlements.ts";
import type { Settlement, World } from "./types.ts";
import { advance } from "./world.ts";

// The village tunnel, after the defence tunnels villages once dug under the plains (Ranzhuang's is the famous one): it begins as one
// hiding hole under the well and grows a stretch at a time, each stretch opening one more of its ways, until it runs from the well to the
// fields. Digging a stretch takes the wanderer a season and ten coin of timber, and the village digs beside them only if it is not in
// turmoil. When raiders come, the village goes underground: the deeper the tunnel, the less they find, and once the watch has its bell
// (the seventh stretch) they find an empty village and give up. A tunnel nobody digs in for ten years loses its newest stretch.
export const tunnelLength = 8;
export const stretchCost = 10;
export const stretchWeeks = 13;
export const caveInWeeks = 520;

// Each stretch's name, in the order they are dug (the ledger keeps it as what was dug).
export const stretches = [
  "well hole",
  "grain store",
  "hearth door",
  "trough hatch",
  "air well",
  "shrine stair",
  "watch bell",
  "long way",
] as const;

// What a raid takes from a place whose tunnel has `level` stretches: a share of its coin and food (1/n; 0 takes none), the unrest it
// stirs, how many bandits it scatters, and whether it is turned away altogether.
export interface Shelter {
  readonly coin: number;
  readonly food: number;
  readonly scatter: number;
  readonly turned: boolean;
  readonly unrest: number;
}

export function shelterOf(level: number): Shelter {
  if (level >= 7)
    return { coin: 0, food: 0, scatter: 25, turned: true, unrest: 0 };
  return {
    coin: level >= 4 ? 8 : 4,
    food: level >= 2 ? 10 : 5,
    scatter: level >= 5 ? 15 : 10,
    turned: false,
    unrest: level >= 1 ? 2 : 4,
  };
}

export function dig(world: World): string | null {
  if (world.communion !== null) return "the Archon is speaking: answer it";
  if (world.climb.band > 0) return "there is no digging on the mountain";
  if (world.standoff >= 0) return "a standoff must be answered first";
  const place = here(world);
  if (place === undefined) return "there is no village here to dig under";
  if (place.tunnel >= tunnelLength)
    return "the tunnel is finished, from the well to the fields";
  if (place.unrest >= 80) return "the village is in too much turmoil to dig";
  if (world.wanderer.coin < stretchCost)
    return "a stretch of tunnel needs ten coin for its timber";
  world.wanderer.coin -= stretchCost;
  // Digging on from a tunnel an earlier generation of the line left is reopening it.
  if (place.tunnel > 0 && place.tunnelBy < world.wanderer.generation)
    world.counters.reopened += 1;
  place.tunnel += 1;
  place.tunnelBy = world.wanderer.generation;
  place.tunnelWeek = world.week;
  world.counters.dug += 1;
  world.counters.tunnelled = Math.max(world.counters.tunnelled, place.tunnel);
  record(world, {
    kind: "dug",
    place: place.name,
    what: stretches[place.tunnel - 1] ?? "",
  });
  advance(world, stretchWeeks, true);
  return null;
}

// A season's settling: a tunnel nobody has dug in for ten years loses its newest stretch.
export function settleTunnel(world: World, place: Settlement): void {
  if (place.tunnel <= 0 || world.week - place.tunnelWeek < caveInWeeks) return;
  place.tunnel -= 1;
  place.tunnelWeek = world.week;
}
