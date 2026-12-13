import { byInput } from "@frostbite/game-sdk/touch";

import { archons } from "../agents/lexicon.ts";
import { toward } from "../agents/intent.ts";
import { peakAt, peaks, reach } from "../rules/chunks.ts";
import { here } from "../rules/settlements.ts";
import type { World } from "../rules/types.ts";
import type { Outcome, RunSession } from "../session.ts";

// A journey: the wanderer walks to a peak's foot a stretch at a time, as one choice, so the long road to the mountains is one key (M), one
// line ("go to the mountain") or one tap (Peak, on the walking ring) instead of twenty. Each stretch is still a travel the rules record and
// replay, with its weeks, its provisions and whatever it meets. It stops at the foot, or sooner when something needs the player: a bandit
// at a gate, the Archon speaking, the chronicle's end, or a village reached with too few provisions for the rest of the way, where they can
// buy more before going on.

// The farthest foot is twenty-two stretches from where a chronicle begins, so this only guards against a road that never ends.
const longest = 64;

// How to climb, for the line that says the wanderer has reached a foot.
export const climbHint = (): string =>
  byInput("climb with R, or type climb", "tap the ground and choose Climb");

// Whether a journey stops where the wanderer now stands, `left` stretches short of the foot.
export function halts(world: World, left: number): boolean {
  if (world.ended || world.standoff >= 0 || world.communion !== null)
    return true;
  const provisions = world.wanderer.provisions;
  return here(world) !== undefined && provisions <= 2 && provisions < left;
}

// The way a journey to a peak goes from where the wanderer stands, or null to stop.
export function toPeak(peak: number): (world: World) => number | null {
  let steps = 0;
  return (world) => {
    const base = peaks(world.seed)[peak];
    if (base === undefined || (base.x === world.x && base.y === world.y))
      return null;
    if (steps >= longest || (steps > 0 && halts(world, reach(base, world))))
      return null;
    steps += 1;
    return toward(world, peak);
  };
}

export function journeyTo(session: RunSession, peak: number): Outcome {
  const world = session.state();
  if (peakAt(world.seed, world.x, world.y) === peak && world.climb.band === 0)
    return {
      ok: false,
      reason: `you are at the foot of ${archons[peak]?.peak ?? "the peak"} already: ${climbHint()}`,
    };
  return session.journey(toPeak(peak));
}
