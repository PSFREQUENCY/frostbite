import { weeksPerSeason } from "./constants.ts";
import { bribe, sabotage, steal, threaten } from "./acts-dark.ts";
import { offer, protect, teach, trade } from "./acts-good.ts";
import { record } from "./ledger.ts";
import { ageOf } from "./people.ts";
import { here } from "./settlements.ts";
import { answerStandoff } from "./standoff.ts";
import {
  goods,
  type Good,
  type Person,
  type Settlement,
  type Verb,
  type World,
} from "./types.ts";
import { improve } from "./wanderer.ts";
import { advance } from "./world.ts";

// A deed in a settlement: a verb, its target (a person's id; -1 to -6 for one of the works; -7 for the place itself) and, for a trade, the
// good. The rules check the deed can be done, do it, and let the time it took pass (a week; a season for teaching; no time to look).
export const placeTarget = -7;
export const workOf = (target: number): number =>
  target <= -1 && target >= -6 ? -target - 1 : -1;

export interface Act {
  readonly good: Good | "";
  readonly target: number;
  readonly verb: Verb;
}

const weeksFor: Readonly<Record<Verb, number>> = {
  bribe: 1,
  observe: 0,
  offer: 1,
  protect: 1,
  sabotage: 1,
  steal: 1,
  teach: weeksPerSeason,
  threaten: 1,
  trade: 1,
};

// Meeting a person for the first time; one who has heard of the house already is a stranger the wanderer's name reached first.
function meet(world: World, place: Settlement, person: Person): void {
  if (person.met) return;
  person.met = true;
  improve(world, "composure", 1);
  if (person.heard < 25) return;
  world.counters.strangers += 1;
  record(world, {
    cause: world.lastDeed,
    kind: "stranger",
    place: place.name,
    who: person.name,
  });
}

function onPerson(
  world: World,
  place: Settlement,
  act: Act,
  person: Person,
): string | null {
  const child = person.role === "child";
  if (child && act.verb === "teach" && ageOf(person, world.week) < 10)
    return `${person.name} is too young to be taught`;
  if (child && !["observe", "offer", "teach"].includes(act.verb))
    return `${person.name} is only a child`;
  meet(world, place, person);
  switch (act.verb) {
    case "observe":
      return null;
    case "trade":
      return act.good === ""
        ? "say what to trade for"
        : trade(world, place, person, act.good);
    case "offer":
      return offer(world, place, person);
    case "teach":
      return teach(world, place, person);
    case "protect":
      protect(world, place, person);
      return null;
    case "bribe":
      return bribe(world, place, person);
    case "threaten":
      threaten(world, place, person);
      return null;
    case "steal":
      return steal(world, place, person, -1);
    case "sabotage":
      return "sabotage is done to a building, not a person";
  }
}

function onWork(
  world: World,
  place: Settlement,
  act: Act,
  work: number,
): string | null {
  if (act.verb === "observe") return null;
  if (act.verb === "steal") return steal(world, place, undefined, work);
  if (act.verb === "sabotage") return sabotage(world, place, work);
  return `you cannot ${act.verb} a building`;
}

function onPlace(world: World, place: Settlement, act: Act): string | null {
  if (act.verb === "observe") return null;
  if (act.verb !== "protect")
    return `you cannot ${act.verb} a whole settlement`;
  protect(world, place, undefined);
  return null;
}

export const isGood = (value: string): value is Good =>
  (goods as readonly string[]).includes(value);

// Does a deed. Returns why it cannot be done, or null.
export function act(world: World, deed: Act): string | null {
  if (world.communion !== null) return "the Archon is speaking: answer it";
  const place = here(world);
  if (place === undefined)
    return world.climb.band > 0
      ? "there is no one up here"
      : "there is no one here to deal with";
  if (deed.good !== "" && deed.verb !== "trade")
    return "only a trade names a good";
  if (world.standoff >= 0) {
    if (deed.target !== world.standoff)
      return "a standoff must be answered first";
    const refused = answerStandoff(world, deed.verb);
    if (refused !== null) return refused;
    if (deed.verb !== "observe") advance(world, 1, false);
    return null;
  }
  const work = workOf(deed.target);
  const person =
    deed.target >= 0
      ? place.people.find((one) => one.id === deed.target)
      : undefined;
  if (
    deed.target >= 0 &&
    (person === undefined || !person.alive || person.exiled)
  )
    return "there is no such person here";
  const refused =
    person !== undefined
      ? onPerson(world, place, deed, person)
      : work >= 0
        ? onWork(world, place, deed, work)
        : deed.target === placeTarget
          ? onPlace(world, place, deed)
          : "there is no such target";
  if (refused !== null) return refused;
  if (deed.verb !== "observe") world.counters.deeds += 1;
  advance(world, weeksFor[deed.verb], true);
  return null;
}
