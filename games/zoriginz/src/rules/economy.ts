import { maxMercs, mercWage } from "./constants.ts";
import { roll } from "./dice.ts";
import type { Laws } from "./directives.ts";
import { record } from "./ledger.ts";
import { settleTunnel, shelterOf } from "./tunnel.ts";
import { clamp } from "./people.ts";
import { living } from "./settlements.ts";
import { works, type Role, type Settlement, type World } from "./types.ts";

// One season in one settlement: the economic cascade. Food is grown and eaten, coin is made, the price of bread follows the food, unrest
// follows the price, order follows unrest, and when order breaks the guards go over to the bandits, who raid. A burned mill reaches all
// the way down that chain. Every number is whole; every rate is a percent the Archon Directives can change.
const harvest = [90, 110, 140, 50] as const;

// A number from one of a settlement's lists (a work's level, the level it was built to, when its ruin clears), or `none` past its end.
const item = (list: readonly number[], index: number, none = 0): number =>
  list[index] ?? none;

export const seasonOf = (week: number): number => Math.floor((week % 52) / 13);

export const breadPrice = (place: Settlement): number =>
  clamp(2 + Math.trunc((place.population * 6) / (place.food + 10)), 2, 60);

// How well taught the living people of a role are, added up (each lesson makes a craft give more).
const taughtOf = (place: Settlement, role: Role): number =>
  living(place)
    .filter((one) => one.role === role)
    .reduce((sum, one) => sum + one.taught, 0);

export function prosperityOf(place: Settlement): number {
  const fed = Math.min(
    30,
    Math.trunc((place.food * 30) / (place.population + 1)),
  );
  const coin = Math.min(25, Math.trunc(place.coin / 8));
  const order = Math.trunc(place.order / 5);
  const built = place.works.reduce((sum, level) => sum + level, 0) * 2;
  const trouble = Math.trunc(place.unrest / 2) + Math.trunc(place.banditry / 3);
  return clamp(fed + coin + order + built - trouble, 0, 100);
}

// The deed a misfortune here answers to, if the wanderer's line still carries blame for this place.
const blameCause = (place: Settlement): number =>
  place.blame > 0 ? place.blameBy : -1;

function grow(world: World, place: Settlement, laws: Laws): boolean {
  const w = place.works;
  const base =
    20 +
    Math.trunc(place.population / 3) +
    item(w, 0) * 12 +
    taughtOf(place, "miller") * 6 +
    taughtOf(place, "farmer") * 4;
  let percent = Math.trunc(
    (item(harvest, seasonOf(world.week), 100) * laws.food) / 100,
  );
  if (laws.mutation) percent += roll(world, 61) - 30;
  const food =
    place.food +
    Math.trunc((base * Math.max(0, percent)) / 100) -
    Math.trunc((place.population * 2) / 3);
  place.food = clamp(food, 0, 60 + item(w, 1) * 80);
  return food < 0 && !laws.famineFloor;
}

function earn(place: Settlement, laws: Laws): void {
  const w = place.works;
  const made =
    item(w, 3) * 8 +
    item(w, 2) * 6 +
    Math.trunc(place.population / 12) +
    taughtOf(place, "merchant") * 3;
  place.coin = clamp(
    place.coin + Math.trunc((made * laws.coin) / 100) - item(w, 5) * 3,
    0,
    9999,
  );
}

function stir(place: Settlement, laws: Laws, famine: boolean): void {
  const w = place.works;
  const price = breadPrice(place);
  const swing =
    (price > 8 ? Math.trunc((price - 8) / 2) : 0) +
    (famine ? 12 : 0) +
    Math.trunc(place.banditry / 10) +
    Math.trunc(place.blame / 25);
  const calm =
    2 +
    item(w, 4) * 2 +
    taughtOf(place, "keeper") * 2 +
    (place.prosperity >= 60 ? 3 : 0) +
    Math.trunc(place.credit / 20);
  place.unrest = clamp(
    place.unrest + Math.trunc((swing * laws.unrest) / 100) - calm,
    0,
    100,
  );
  const elder = living(place).some((one) => one.role === "elder") ? 10 : 0;
  const target =
    30 +
    item(w, 5) * 15 +
    elder +
    taughtOf(place, "guard") * 5 +
    laws.order -
    Math.trunc(place.unrest / 2);
  place.order = clamp(
    place.order + Math.trunc((target - place.order) / 4),
    0,
    100,
  );
}

function troubles(
  world: World,
  place: Settlement,
  laws: Laws,
  famine: boolean,
): void {
  if (famine) {
    place.famines += 1;
    place.population = Math.max(
      10,
      place.population - Math.max(1, Math.trunc(place.population / 15)),
    );
    record(world, {
      cause: blameCause(place),
      kind: "famine",
      place: place.name,
    });
  }
  const guard = living(place).find(
    (one) => one.role === "guard" && !one.leader,
  );
  if (place.unrest >= 60 && place.order <= 35 && guard !== undefined) {
    guard.role = "bandit";
    place.banditry = Math.min(100, place.banditry + 20);
    record(world, {
      cause: blameCause(place),
      kind: "defection",
      place: place.name,
      who: guard.name,
    });
  }
  const leaders = living(place).filter((one) => one.leader);
  const growth =
    (place.unrest > 40 ? Math.trunc((place.unrest - 40) / 6) : 0) +
    leaders.length * 5;
  place.banditry = clamp(
    place.banditry +
      Math.trunc((growth * laws.bandit) / 100) -
      item(place.works, 5) * 2 -
      1,
    0,
    100,
  );
  for (const leader of leaders) {
    const room = Math.max(0, maxMercs * mercWage * 2 - leader.chest);
    const take = Math.min(room, Math.trunc(place.coin / 6));
    place.coin -= take;
    leader.chest += take;
  }
  // With nothing left worth taking, the bandits drift away; a raid itself scatters some of them with their loot.
  if (place.coin < 20 && place.food < 10)
    place.banditry = Math.max(0, place.banditry - 5);
  if (place.banditry < 50) return;
  // The deeper the village's tunnel, the less the raiders find; with the bell and the long way out, they find nobody at all.
  const shelter = shelterOf(place.tunnel);
  if (shelter.coin > 0) place.coin -= Math.trunc(place.coin / shelter.coin);
  if (shelter.food > 0) place.food -= Math.trunc(place.food / shelter.food);
  place.unrest = Math.min(100, place.unrest + shelter.unrest);
  place.banditry = Math.max(0, place.banditry - shelter.scatter);
  const cause =
    blameCause(place) >= 0 ? blameCause(place) : (leaders[0]?.wrongedBy ?? -1);
  if (shelter.turned) world.counters.sheltered += 1;
  record(world, {
    cause,
    kind: shelter.turned ? "sheltered" : "raid",
    place: place.name,
    who: leaders[0]?.name ?? "",
  });
}

// Fallen works are rebuilt to what they were, one a season if there is coin; a master builder (or an age of invention) raises them higher.
function build(world: World, place: Settlement, laws: Laws): void {
  const builder = living(place).find((one) => one.role === "builder");
  const cost = Math.max(
    5,
    Math.trunc(((builder === undefined ? 30 : 20) * laws.rebuild) / 100),
  );
  const fallen = place.works.findIndex(
    (level, index) => level < item(place.built, index),
  );
  if (fallen >= 0) {
    if (
      place.coin < cost ||
      place.unrest >= 70 ||
      world.week < item(place.ruins, fallen)
    )
      return;
    place.coin -= cost;
    place.works[fallen] = item(place.works, fallen) + 1;
    if (item(place.works, fallen) < item(place.built, fallen)) return;
    record(world, {
      cause: item(place.scars, fallen, -1),
      kind: "rebuilt",
      place: place.name,
      what: works[fallen] ?? "",
    });
    place.scars[fallen] = -1;
    return;
  }
  if (builder === undefined && !laws.upgrades) return;
  const lowest = place.works.reduce(
    (low, level, index) => (level < item(place.works, low, 3) ? index : low),
    0,
  );
  if (item(place.works, lowest, 3) >= 3 || place.coin < cost + 10) return;
  place.coin -= cost + 10;
  place.works[lowest] = item(place.works, lowest) + 1;
  place.built[lowest] = Math.max(
    item(place.built, lowest),
    item(place.works, lowest),
  );
  record(world, {
    cause: builder?.taughtBy ?? -1,
    kind: "raised",
    place: place.name,
    what: works[lowest] ?? "",
  });
}

export function seasonTick(world: World, place: Settlement, laws: Laws): void {
  const famine = grow(world, place, laws);
  earn(place, laws);
  stir(place, laws, famine);
  troubles(world, place, laws, famine);
  build(world, place, laws);
  settleTunnel(world, place);
  if (
    !famine &&
    place.prosperity >= 60 &&
    place.food >= Math.trunc(place.population / 2)
  )
    place.population = Math.min(
      400,
      place.population + Math.max(1, Math.trunc(place.population / 25)),
    );
  place.prosperity = prosperityOf(place);
  if (!place.golden && place.prosperity >= 90) {
    place.golden = true;
    world.counters.golden += 1;
    record(world, {
      cause: place.credit > 0 ? place.creditBy : -1,
      kind: "golden",
      place: place.name,
    });
  }
  place.blame = Math.max(0, place.blame - 5);
  place.credit = Math.max(0, place.credit - 3);
}
