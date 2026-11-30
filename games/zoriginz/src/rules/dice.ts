import { stepInt } from "@frostbite/game-sdk/seeded";

import type { World } from "./types.ts";

// The chronicle's own randomness: one generator, kept in the state and stepped in a fixed order, so a replay rolls the same numbers.
export function roll(world: World, below: number): number {
  const step = stepInt(world.rng, below);
  world.rng = step.state;
  return step.value;
}
