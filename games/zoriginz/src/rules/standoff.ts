import { leaderGrudge, maxMercs, mercWage, weeksPerYear } from "./constants.ts";
import { roll } from "./dice.ts";
import { lawsOf } from "./directives.ts";
import { record } from "./ledger.ts";
import { here, living } from "./settlements.ts";
import { improve } from "./wanderer.ts";
import type { Person, Settlement, Verb, World } from "./types.ts";

// A standoff: a bandit leader who remembers the wanderer's line meets them at the gate, with as many blades as their chest of the
// settlement's coin pays for. Nothing else can be done until it is answered: talk, make peace (an heirloom of their own blood ends it at
// once; coin may), pay the blades off, fight, or flee. Nobody dies in a standoff: a beaten leader is driven out, a beaten wanderer robbed.
export const mercsOf = (leader: Person): number =>
  Math.min(maxMercs, Math.trunc(leader.chest / mercWage));

// Whether a leader is waiting here (at most once a year each); starts the standoff if so.
export function meetStandoff(world: World): boolean {
  if (world.standoff >= 0) return true;
  const place = here(world);
  if (place === undefined) return false;
  const leader = living(place).find(
    (one) =>
      one.leader &&
      one.grudge >= leaderGrudge &&
      world.week - one.lastStandoff >= weeksPerYear,
  );
  if (leader === undefined) return false;
  leader.lastStandoff = world.week;
  leader.met = true;
  world.standoff = leader.id;
  return true;
}

export const peacePrice = (leader: Person): number =>
  Math.max(10, mercsOf(leader) * mercWage);

function makePeace(world: World, place: Settlement, leader: Person): void {
  leader.leader = false;
  leader.grudge = 0;
  leader.role = leader.craft === "bandit" ? "farmer" : leader.craft;
  place.coin += leader.chest;
  leader.chest = 0;
  place.banditry = Math.max(0, place.banditry - 25);
  world.counters.mended += 1;
  world.fame += 10;
  record(world, {
    cause: leader.wrongedBy,
    kind: "mended",
    place: place.name,
    who: leader.name,
  });
  leader.wrongedBy = -1;
}

// The heirloom the wanderer carries from the leader's own blood (theirs, a parent's or a grandparent's), if any.
function bloodHeirloom(
  world: World,
  place: Settlement,
  leader: Person,
): number {
  const parent = place.people.find((one) => one.id === leader.parent);
  const blood = new Set([leader.id, leader.parent, parent?.parent ?? -2]);
  return world.wanderer.heirlooms.findIndex((one) => blood.has(one.from));
}

function fight(
  world: World,
  place: Settlement,
  leader: Person,
  withGuards: boolean,
): void {
  const guards = living(place).filter((one) => one.role === "guard").length;
  const help = withGuards ? (place.works[5] ?? 0) * 10 + guards * 8 : 0;
  const power = world.wanderer.endurance + roll(world, 30) + help;
  const enemy = mercsOf(leader) * 8 + 20 + roll(world, 30);
  if (power > enemy) {
    leader.exiled = true;
    place.banditry = Math.max(0, place.banditry - 30);
    world.fame += 8;
    improve(world, "endurance", 3);
    record(world, {
      cause: leader.wrongedBy,
      kind: "drove-out",
      place: place.name,
      who: leader.name,
    });
    return;
  }
  const wanderer = world.wanderer;
  wanderer.coin -= Math.trunc(wanderer.coin / 3);
  wanderer.provisions -= Math.trunc(wanderer.provisions / 2);
  improve(world, "endurance", -3);
  record(world, {
    cause: leader.wrongedBy,
    kind: "robbed",
    place: place.name,
    who: leader.name,
  });
}

// Answers the standoff with a deed. Returns why it cannot be done, or null once done (the standoff may still stand after talk).
export function answerStandoff(world: World, verb: Verb): string | null {
  const place = here(world);
  const leader = place?.people.find((one) => one.id === world.standoff);
  if (place === undefined || leader === undefined) {
    world.standoff = -1;
    return null;
  }
  if (verb === "observe") return null;
  if (verb === "offer") {
    const heirloom = bloodHeirloom(world, place, leader);
    if (heirloom >= 0) {
      world.wanderer.heirlooms.splice(heirloom, 1);
      makePeace(world, place, leader);
    } else {
      const price = peacePrice(leader);
      if (world.wanderer.coin < price)
        return "you have too little coin to make peace";
      world.wanderer.coin -= price;
      leader.grudge = Math.max(0, leader.grudge - 40);
      if (leader.grudge < 30) makePeace(world, place, leader);
      else
        record(world, {
          cause: leader.wrongedBy,
          kind: "paid-off",
          place: place.name,
          who: leader.name,
        });
    }
  } else if (verb === "bribe") {
    const price = Math.trunc(leader.chest / 2) + 10;
    if (world.wanderer.coin < price)
      return "you have too little coin to pay the blades";
    world.wanderer.coin -= price;
    if (lawsOf(world).oaths) return null;
    place.coin += leader.chest;
    leader.chest = 0;
    record(world, {
      cause: leader.wrongedBy,
      kind: "paid-off",
      place: place.name,
      who: leader.name,
    });
  } else if (verb === "threaten" || verb === "protect") {
    fight(world, place, leader, verb === "protect");
  } else
    return "a standoff must be answered first: talk, offer, bribe, threaten, protect, or walk away";
  world.standoff = -1;
  return null;
}

export function flee(world: World): void {
  const place = here(world);
  world.wanderer.provisions = Math.max(0, world.wanderer.provisions - 2);
  record(world, { kind: "fled", place: place?.name ?? "" });
  world.standoff = -1;
}
