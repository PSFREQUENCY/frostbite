import { record } from "./ledger.ts";
import { clamp, sells } from "./people.ts";
import { breadPrice } from "./economy.ts";
import { lawsOf } from "./directives.ts";
import type { Good, Person, Settlement, World } from "./types.ts";
import { improve } from "./wanderer.ts";

// The deeds that build: trade, offer, teach and protect. Each feeds the settlement or a person, raises the house's fame, and is credited
// to the place, so the good years that follow are the wanderer's echoes too.
const bundle: Readonly<Record<Good, number>> = {
  lantern: 1,
  pitons: 1,
  provisions: 4,
  rope: 1,
  warmth: 2,
};
const gearPrice: Readonly<Record<Good, number>> = {
  lantern: 20,
  pitons: 9,
  provisions: 0,
  rope: 12,
  warmth: 6,
};

export function priceOf(
  world: World,
  place: Settlement,
  seller: Person,
  good: Good,
): number {
  const base =
    good === "provisions"
      ? 4 + Math.trunc(breadPrice(place) / 2)
      : Math.trunc(
          (gearPrice[good] * (150 - place.prosperity) * lawsOf(world).gear) /
            10_000,
        );
  return Math.max(1, seller.trust >= 50 ? Math.trunc((base * 4) / 5) : base);
}

function credit(world: World, place: Settlement, id: number): void {
  place.credit = Math.min(100, place.credit + 20);
  place.creditBy = id;
  world.lastDeed = id;
}

export function trade(
  world: World,
  place: Settlement,
  seller: Person,
  good: Good,
): string | null {
  if (!(sells[seller.role] ?? []).includes(good))
    return `${seller.name} has no ${good} to sell`;
  const price = priceOf(world, place, seller, good);
  if (world.wanderer.coin < price) return "you have too little coin";
  world.wanderer.coin -= price;
  place.coin += price;
  const wanderer = world.wanderer;
  if (good === "lantern") wanderer.lanterns += bundle.lantern;
  else wanderer[good] += bundle[good];
  seller.trust = clamp(seller.trust + 3, -100, 100);
  world.counters.trades += 1;
  world.lastDeed = record(world, {
    kind: "trade",
    place: place.name,
    size: price,
    what: good,
    who: seller.name,
  });
  return null;
}

// A need met changes a person: trust, and sometimes an heirloom pressed into the wanderer's hands.
function needMet(world: World, place: Settlement, person: Person): void {
  person.need = "none";
  person.needAmount = 0;
  person.trust = clamp(person.trust + 25, -100, 100);
  world.counters.needsMet += 1;
  world.counters.kindness += 1;
  world.fame += 4;
  improve(world, "composure", 2);
  let what = "";
  if (person.heirloom >= 0 && person.trust >= 50) {
    world.wanderer.heirlooms.push({ from: person.id, id: person.heirloom });
    person.heirloom = -1;
    what = "heirloom";
  }
  credit(
    world,
    place,
    record(world, {
      kind: "need-met",
      place: place.name,
      what,
      who: person.name,
    }),
  );
}

// A grudge eased by kindness; one that was sworn (40 or more) and is let go entirely is a debt repaid.
function ease(world: World, place: Settlement, person: Person): void {
  const sworn = person.grudge >= 40;
  person.grudge = Math.max(0, person.grudge - 20);
  if (!sworn || person.grudge > 0) return;
  world.counters.mended += 1;
  record(world, {
    cause: person.wrongedBy,
    kind: "mended",
    place: place.name,
    who: person.name,
  });
  person.wrongedBy = -1;
}

export function offer(
  world: World,
  place: Settlement,
  person: Person,
): string | null {
  const wanderer = world.wanderer;
  if (person.need === "coin" || person.need === "food") {
    const purse = person.need === "coin" ? "coin" : "provisions";
    const give = Math.min(wanderer[purse], person.needAmount);
    if (give <= 0)
      return person.need === "coin"
        ? "you have no coin to give"
        : "you have no provisions to give";
    wanderer[purse] -= give;
    person.needAmount -= give;
    if (person.needAmount <= 0) needMet(world, place, person);
    else {
      person.trust = clamp(person.trust + 8, -100, 100);
      credit(
        world,
        place,
        record(world, {
          kind: "offer",
          place: place.name,
          size: give,
          who: person.name,
        }),
      );
    }
  } else {
    const gift = Math.min(5, wanderer.coin);
    if (gift <= 0) return "you have no coin to give";
    wanderer.coin -= gift;
    person.trust = clamp(person.trust + 4, -100, 100);
    credit(
      world,
      place,
      record(world, {
        kind: "offer",
        place: place.name,
        size: gift,
        who: person.name,
      }),
    );
  }
  world.counters.kindness += 1;
  ease(world, place, person);
  return null;
}

export function teach(
  world: World,
  place: Settlement,
  person: Person,
): string | null {
  if (person.taught >= 3) return `${person.name} has learned all you can teach`;
  person.taught += 1;
  person.trust = clamp(person.trust + 10, -100, 100);
  const id = record(world, {
    kind: "teach",
    place: place.name,
    size: person.taught,
    who: person.name,
  });
  if (person.taughtBy < 0) person.taughtBy = id;
  world.counters.taught += 1;
  world.fame += 3;
  improve(world, "composure", 2);
  if (person.role === "apprentice" || person.role === "child") {
    const fee = Math.min(5, place.coin);
    place.coin -= fee;
    world.wanderer.coin += fee;
  }
  credit(world, place, id);
  if (person.need === "knowledge") needMet(world, place, person);
  return null;
}

export function protect(
  world: World,
  place: Settlement,
  person: Person | undefined,
): void {
  const wage = Math.min(
    place.coin,
    6 + Math.min(20, Math.trunc(place.banditry / 2)),
  );
  place.coin -= wage;
  world.wanderer.coin += wage;
  place.banditry = Math.max(
    0,
    place.banditry - 15 - Math.trunc(world.wanderer.endurance / 10),
  );
  place.order = Math.min(100, place.order + 5);
  place.unrest = Math.max(0, place.unrest - 3);
  improve(world, "endurance", 2);
  world.counters.protects += 1;
  world.fame += 2;
  credit(
    world,
    place,
    record(world, {
      kind: "protect",
      place: place.name,
      size: wage,
      who: person?.name ?? "",
    }),
  );
  if (person === undefined) return;
  person.fear = 0;
  person.trust = clamp(person.trust + 6, -100, 100);
  if (person.need === "safety") needMet(world, place, person);
}
