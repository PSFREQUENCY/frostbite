import type { JsonValue } from "@frostbite/game-sdk/protocol";

import { zoriginzRules as rules } from "../../src/rules/index.ts";
import { here } from "../../src/rules/settlements.ts";
import type { World } from "../../src/rules/types.ts";

// Small helpers for tests that step the rules by hand: a fresh chronicle, one choice, the reason one is refused, and a walk to open
// country.
export const testSeed = 20_261_124;

export function begin(seed = testSeed): World {
  const started = rules.init(seed, {});
  if (!started.ok) throw new Error(started.reason);
  return started.state;
}

export const stepOf = (
  world: World,
  type: string,
  data: Record<string, JsonValue> = {},
) => rules.step(world, { data, type });

// The world after a choice the test expects the rules to accept.
export function go(
  world: World,
  type: string,
  data: Record<string, JsonValue> = {},
): World {
  const stepped = stepOf(world, type, data);
  if (!stepped.ok) throw new Error(`${type} was refused: ${stepped.reason}`);
  return stepped.state;
}

export function reasonOf(
  world: World,
  type: string,
  data: Record<string, JsonValue> = {},
): string | null {
  const stepped = stepOf(world, type, data);
  return stepped.ok ? null : stepped.reason;
}

export const deed = (verb: string, target: number, good = "") => ({
  good,
  target,
  verb,
});

// Walks out of the village to the nearest chunk with nobody in it.
export function away(world: World): World {
  for (let dir = 0; dir < 8; dir += 1) {
    const out = go(world, "travel", { dir });
    if (here(out) === undefined) return out;
  }
  throw new Error("every chunk around the village has a village in it");
}

// Changes a copy of a world the way a test needs it set up (only ever a copy: the rules never see the original changed).
export function shaped(world: World, change: (copy: World) => void): World {
  const copy = structuredClone(world);
  change(copy);
  return copy;
}
