import { skillCap, startPurse, weeksPerYear } from "./constants.ts";
import { roll } from "./dice.ts";
import { record } from "./ledger.ts";
import { wandererName } from "./names.ts";
import type { Wanderer, World } from "./types.ts";

// The wanderer: the one the player is, and after them their heir. Skills grow by what a wanderer does; an heir takes up the road at
// twenty with three fifths of each skill, the purse, the gear and the heirlooms, and the house's name and its deeds go on.
export type Skill = "composure" | "endurance" | "navigation";

export function firstWanderer(world: World): Wanderer {
  const born = world.week - 20 * weeksPerYear;
  return {
    ...startPurse,
    born,
    composure: 10,
    dies: born + (64 + roll(world, 19)) * weeksPerYear,
    endurance: 10,
    generation: 1,
    heirlooms: [],
    name: wandererName(world.seed, 1),
    navigation: 10,
  };
}

export function improve(world: World, skill: Skill, amount: number): void {
  world.wanderer[skill] = Math.min(
    skillCap,
    Math.max(0, world.wanderer[skill] + amount),
  );
}

const heirSkill = (value: number): number => Math.trunc((value * 3) / 5);

// The wanderer's life ends (of age, or lost on a mountain): their heir takes up the road where they fell.
export function succeed(world: World, place: string): void {
  const old = world.wanderer;
  const generation = old.generation + 1;
  const born = world.week - 20 * weeksPerYear;
  world.wanderer = {
    ...old,
    born,
    composure: heirSkill(old.composure),
    dies: born + (62 + roll(world, 23)) * weeksPerYear,
    endurance: heirSkill(old.endurance),
    generation,
    name: wandererName(world.seed, generation),
    navigation: heirSkill(old.navigation),
  };
  record(world, {
    kind: "succession",
    place,
    what: old.name,
    who: world.wanderer.name,
  });
}

export const ageOfWanderer = (world: World): number =>
  Math.floor((world.week - world.wanderer.born) / weeksPerYear);
