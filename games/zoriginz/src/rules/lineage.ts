import { comeOfAge, leaderGrudge, maxPeople } from "./constants.ts";
import { roll } from "./dice.ts";
import type { Laws } from "./directives.ts";
import { record } from "./ledger.ts";
import type { Draw } from "./noise.ts";
import { ageOf, clamp, has, isAdult, keeperOf, makePerson } from "./people.ts";
import { freshName, living } from "./settlements.ts";
import {
  trait,
  works,
  type Person,
  type Role,
  type Settlement,
  type World,
} from "./types.ts";

// One year in the lives of a settlement's people: grudges fade (or not, under an Age of Oaths), people die and their heirs take up their
// work, their heirlooms and their grudges; children are born and come of age; a pupil the wanderer taught becomes a master builder; and a
// grown child of a wronged family may rise to lead the bandits, paid from the settlement's own coin.
const crafts: ReadonlySet<Role> = new Set<Role>([
  "baker",
  "builder",
  "elder",
  "guard",
  "keeper",
  "merchant",
  "miller",
  "smith",
]);
const bits = Object.values(trait);

const drawOf = (world: World): Draw => ({
  next: (below) => roll(world, below),
});

function heirOf(
  place: Settlement,
  dead: Person,
  week: number,
): Person | undefined {
  const children = living(place).filter(
    (one) => one.parent === dead.id && isAdult(one, week),
  );
  const eldest = children.reduce<Person | undefined>(
    (old, one) => (old === undefined || one.born < old.born ? one : old),
    undefined,
  );
  return (
    eldest ??
    (crafts.has(dead.role)
      ? living(place).find((one) => one.role === "apprentice")
      : undefined)
  );
}

function die(world: World, place: Settlement, dead: Person, laws: Laws): void {
  dead.alive = false;
  if (dead.met)
    record(world, { kind: "death", place: place.name, who: dead.name });
  const heir = heirOf(place, dead, world.week);
  if (heir === undefined) return;
  if (dead.heirloom >= 0 && heir.heirloom < 0) heir.heirloom = dead.heirloom;
  heir.trust = clamp(heir.trust + Math.trunc(dead.trust / 2), -100, 100);
  const passed = has(heir, trait.vengeful)
    ? dead.grudge
    : Math.trunc((dead.grudge * laws.grudgeInherit) / 100);
  if (passed > heir.grudge && dead.wrongedBy >= 0) {
    heir.grudge = Math.min(100, passed);
    if (passed >= 30) {
      world.counters.inherited += 1;
      heir.wrongedBy = record(world, {
        cause: dead.wrongedBy,
        kind: "inherit-grudge",
        place: place.name,
        what: dead.name,
        who: heir.name,
      });
    }
  }
  if (crafts.has(dead.role) && !crafts.has(heir.role)) {
    heir.role = dead.role;
    heir.craft = dead.role;
  }
}

function comeOfAgeAll(world: World, place: Settlement): void {
  for (const one of living(place)) {
    const age = ageOf(one, world.week);
    if (one.role === "child" && age >= comeOfAge)
      one.role = one.craft === "farmer" ? "farmer" : "apprentice";
    if (one.role === "apprentice" && one.taught >= 2 && age >= 18) {
      one.role = "builder";
      one.craft = "builder";
      if (one.taughtBy >= 0) world.counters.pupils += 1;
      record(world, {
        cause: one.taughtBy,
        kind: "pupil-rise",
        place: place.name,
        who: one.name,
      });
    }
  }
}

function rise(world: World, place: Settlement): void {
  for (const one of living(place)) {
    const wronged = one.wrongedBy >= 0 && one.grudge >= leaderGrudge;
    if (one.leader || !wronged || !isAdult(one, world.week)) continue;
    if (!has(one, trait.vengeful) && one.grudge < 70) continue;
    one.leader = true;
    one.role = "bandit";
    one.chest = Math.trunc(place.coin / 3);
    place.coin -= one.chest;
    place.banditry = Math.min(100, place.banditry + 25);
    world.counters.bandits += 1;
    one.wrongedBy = record(world, {
      cause: one.wrongedBy,
      kind: "bandit-rise",
      place: place.name,
      who: one.name,
    });
  }
}

function births(world: World, place: Settlement, laws: Laws): void {
  if (
    living(place).length >= maxPeople - 2 ||
    place.food < Math.trunc(place.population / 3)
  )
    return;
  const parent = living(place).find((one) => {
    const age = ageOf(one, world.week);
    return (
      isAdult(one, world.week) &&
      age >= 20 &&
      age <= 45 &&
      !one.leader &&
      one.role !== "bandit"
    );
  });
  if (parent === undefined || roll(world, 100) >= laws.births) return;
  const draw = drawOf(world);
  const inherited =
    bits.find((bit) => (parent.traits & bit) !== 0) ?? trait.kind;
  const child = makePerson(world, draw, {
    age: 0,
    name: freshName(world, place.people, world.nextPerson),
    parent: parent.id,
    role: "child",
    traits: inherited | (bits[draw.next(bits.length)] ?? trait.curious),
  });
  if (has(child, trait.brave) && has(child, trait.fearful))
    child.traits &= ~trait.fearful;
  child.craft = crafts.has(parent.role) ? parent.role : "farmer";
  child.grudge = Math.trunc(parent.grudge / 2);
  child.wrongedBy = parent.wrongedBy;
  child.trust = Math.trunc(parent.trust / 2);
  place.people.push(child);
  if (parent.met)
    record(world, {
      kind: "birth",
      place: place.name,
      what: parent.name,
      who: child.name,
    });
}

// A work with no one to keep it draws a newcomer; a settlement with no elder raises its oldest grown person to the role.
function newcomers(world: World, place: Settlement): void {
  if (place.unrest >= 60) return;
  works.forEach((work, index) => {
    const role = keeperOf[work];
    if (
      (place.works[index] ?? 0) < 1 ||
      living(place).some((one) => one.role === role)
    )
      return;
    if (living(place).length >= maxPeople) return;
    const draw = drawOf(world);
    const name = freshName(world, place.people, world.nextPerson);
    place.people.push(
      makePerson(world, draw, {
        age: 20 + draw.next(16),
        name,
        parent: -1,
        role,
        traits: trait.curious,
      }),
    );
  });
  if (living(place).some((one) => one.role === "elder")) return;
  const grown = living(place).filter(
    (one) => isAdult(one, world.week) && one.role !== "bandit",
  );
  const oldest = grown.reduce<Person | undefined>(
    (old, one) => (old === undefined || one.born < old.born ? one : old),
    undefined,
  );
  if (oldest !== undefined) oldest.role = "elder";
}

function laws(world: World, place: Settlement, rules: Laws): void {
  if (rules.mutation)
    for (const one of living(place)) {
      if (roll(world, 5) !== 0) continue;
      one.traits ^= bits[roll(world, bits.length)] ?? 0;
      if (has(one, trait.brave) && has(one, trait.fearful))
        one.traits &= ~trait.fearful;
    }
  if (!rules.fires || roll(world, 4) !== 0) return;
  const standing = place.works.flatMap((level, index) =>
    level > 0 ? [index] : [],
  );
  const burnt = standing[roll(world, Math.max(1, standing.length))];
  if (burnt === undefined) return;
  place.works[burnt] = (place.works[burnt] ?? 1) - 1;
  record(world, { kind: "fire", place: place.name, what: works[burnt] ?? "" });
}

export function yearTick(world: World, place: Settlement, rules: Laws): void {
  for (const one of living(place)) {
    one.grudge = clamp(one.grudge - rules.grudgeFade, 0, 100);
    one.fear = Math.max(0, one.fear - 10);
  }
  for (const one of living(place))
    if (world.week >= one.dies) die(world, place, one, rules);
  comeOfAgeAll(world, place);
  rise(world, place);
  births(world, place, rules);
  newcomers(world, place);
  laws(world, place, rules);
  const dead = place.people.filter((one) => !one.alive || one.exiled);
  const extra = place.people.length - maxPeople;
  if (extra > 0) {
    const gone = new Set(dead.slice(0, extra).map((one) => one.id));
    place.people = place.people.filter((one) => !gone.has(one.id));
  }
}
