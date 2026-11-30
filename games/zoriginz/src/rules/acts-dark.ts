import { weeksPerYear } from "./constants.ts";
import { roll } from "./dice.ts";
import { lawsOf } from "./directives.ts";
import { record } from "./ledger.ts";
import { clamp, has, keeperOf } from "./people.ts";
import { living } from "./settlements.ts";
import {
  trait,
  works,
  type Person,
  type Settlement,
  type World,
} from "./types.ts";
import { improve } from "./wanderer.ts";

// The deeds that take: bribe, threaten, steal and sabotage. Each pays now and is remembered: the person wronged (and their blood) holds a
// grudge that names the deed, and the place carries blame for it, so the hunger, the raids and the risen bandits that follow are the
// wanderer's echoes. A ruined work cannot be rebuilt for two years.
function blame(
  world: World,
  place: Settlement,
  amount: number,
  id: number,
): void {
  place.blame = Math.min(100, place.blame + amount);
  place.blameBy = id;
  world.lastDeed = id;
  world.counters.cruelty += 1;
}

export function wrong(person: Person, amount: number, id: number): void {
  person.grudge = Math.min(100, person.grudge + amount);
  person.trust = clamp(person.trust - amount, -100, 100);
  person.wrongedBy = id;
  person.met = true;
}

export function bribe(
  world: World,
  place: Settlement,
  person: Person,
): string | null {
  const price = has(person, trait.greedy) ? 10 : 15;
  if (world.wanderer.coin < price) return "you have too little coin";
  world.wanderer.coin -= price;
  world.counters.bribes += 1;
  world.counters.ambition += 1;
  world.infamy += 3;
  if (lawsOf(world).oaths) {
    person.trust = clamp(person.trust - 10, -100, 100);
    world.lastDeed = record(world, {
      kind: "bribe",
      place: place.name,
      size: price,
      what: "refused",
      who: person.name,
    });
    return null;
  }
  person.trust = clamp(person.trust + 20, -100, 100);
  if (person.role === "guard" || person.role === "elder") {
    place.blame = 0;
    person.grudge = Math.max(0, person.grudge - 15);
  }
  world.lastDeed = record(world, {
    kind: "bribe",
    place: place.name,
    size: price,
    who: person.name,
  });
  return null;
}

export function threaten(
  world: World,
  place: Settlement,
  person: Person,
): void {
  const taken = has(person, trait.brave)
    ? 0
    : Math.min(Math.trunc(place.coin / 8), 15);
  place.coin -= taken;
  world.wanderer.coin += taken;
  person.fear = Math.min(100, person.fear + 30);
  const id = record(world, {
    kind: "threaten",
    place: place.name,
    size: taken,
    who: person.name,
  });
  wrong(
    person,
    (has(person, trait.vengeful) ? 30 : 15) +
      (has(person, trait.brave) ? 10 : 0),
    id,
  );
  world.counters.ambition += 1;
  world.infamy += 4;
  blame(world, place, 40, id);
}

// What can be taken from each work (nothing from the mill, the shrine or the watch).
const loot: readonly (
  readonly ["coin" | "pitons" | "provisions", number] | null
)[] = [null, ["provisions", 6], ["pitons", 1], ["coin", 30], null, null];

export function steal(
  world: World,
  place: Settlement,
  person: Person | undefined,
  work: number,
): string | null {
  const from = work >= 0 ? loot[work] : (["coin", 25] as const);
  if (from === null || from === undefined)
    return `there is nothing in the ${works[work] ?? "place"} worth taking`;
  const keeper =
    person ??
    living(place).find((one) => one.role === keeperOf[works[work] ?? "mill"]);
  world.infamy += 3;
  if (roll(world, 100) < 40 + Math.trunc(world.wanderer.navigation / 2)) {
    const [kind, most] = from;
    const amount =
      kind === "coin" ? Math.min(Math.trunc(place.coin / 5), most) : most;
    if (kind === "coin") place.coin -= amount;
    if (kind === "provisions") place.food = Math.max(0, place.food - amount);
    world.wanderer[kind] += amount;
    improve(world, "navigation", 1);
    const id = record(world, {
      kind: "steal",
      place: place.name,
      size: amount,
      what: kind,
      who: keeper?.name ?? "",
    });
    blame(world, place, 20, id);
    return null;
  }
  world.infamy += 6;
  place.unrest = Math.min(100, place.unrest + 3);
  const id = record(world, {
    kind: "caught",
    place: place.name,
    who: keeper?.name ?? "",
  });
  if (keeper !== undefined) wrong(keeper, 20, id);
  blame(world, place, 40, id);
  return null;
}

// Brings a work down. Its keeper and their children and grandchildren remember; the vengeful remember harder.
export function sabotage(
  world: World,
  place: Settlement,
  work: number,
): string | null {
  const level = place.works[work] ?? 0;
  const name = works[work] ?? "mill";
  if (level <= 0) return `the ${name} is already in ruins`;
  place.works[work] = 0;
  place.ruins[work] = world.week + 2 * weeksPerYear;
  const id = record(world, {
    kind: "sabotage",
    place: place.name,
    size: level,
    what: name,
  });
  place.scars[work] = id;
  const keeper = living(place).find((one) => one.role === keeperOf[name]);
  if (keeper !== undefined) {
    wrong(keeper, has(keeper, trait.vengeful) ? 70 : 50, id);
    const children = living(place).filter((one) => one.parent === keeper.id);
    const childIds = new Set(children.map((one) => one.id));
    for (const one of living(place))
      if (childIds.has(one.id) || childIds.has(one.parent))
        wrong(one, has(one, trait.vengeful) ? 60 : 40, id);
  }
  place.unrest = Math.min(100, place.unrest + 15);
  if (name === "watch") place.order = Math.max(0, place.order - 20);
  if (name === "granary") place.food = Math.trunc(place.food / 2);
  if (name === "market") place.coin -= Math.trunc(place.coin / 3);
  world.counters.sabotages += 1;
  world.counters.cruelty += 1;
  world.counters.ambition += 1;
  world.infamy += 10;
  blame(world, place, 100, id);
  return null;
}
