import { hasSettlement, settlementSize } from "./chunks.ts";
import { maxKnown, maxLegends } from "./constants.ts";
import { personName, placeName } from "./names.ts";
import { drawFrom, hash, type Draw } from "./noise.ts";
import { keeperOf, makePerson, traitsFrom } from "./people.ts";
import {
  trait,
  works,
  type Person,
  type Role,
  type Settlement,
  type World,
} from "./types.ts";

// Settlements: how one is founded the first time the wanderer walks into it (from its coordinates, so the same place always holds the same
// people at the start), and how the known world is kept to a size the rules can simulate every season.
const worksBySize: readonly (readonly number[])[] = [
  [1, 1, 0, 0, 1, 0],
  [2, 1, 1, 1, 1, 1],
  [2, 2, 2, 2, 2, 2],
];
const peopleBySize = [40, 90, 180];

// A name no one living nearby (nor the wanderer) already answers to.
export function freshName(
  world: World,
  people: readonly Person[],
  key: number,
): string {
  const taken = new Set([
    world.wanderer.name,
    ...people.filter((one) => one.alive).map((one) => one.name),
  ]);
  for (let turn = 0; turn < 64; turn += 1) {
    const name = personName(world.seed, key + turn);
    if (!taken.has(name)) return name;
  }
  return personName(world.seed, key);
}

function person(
  world: World,
  draw: Draw,
  people: Person[],
  shape: {
    readonly age: number;
    readonly role: Role;
    readonly parent?: number;
  },
): Person {
  const parent = shape.parent ?? -1;
  const key = hash(world.seed, draw.next(1 << 30), parent, 31);
  const made = makePerson(world, draw, {
    age: shape.age,
    name: freshName(world, people, key),
    parent,
    role: shape.role,
    traits: traitsFrom(draw),
  });
  people.push(made);
  return made;
}

// The first village: an elder, the miller and his daughter the baker, the baker's own daughter (twelve, and quick to remember a wrong),
// the smith and the guard. Five people the wanderer can deal with from the first week, and a child who will be grown in four years.
function firstPeople(world: World, draw: Draw): Person[] {
  const people: Person[] = [];
  const cast = (role: Role, age: number, traits: number, parent = -1) => {
    const made = person(world, draw, people, { age, parent, role });
    made.traits = traits;
    return made;
  };
  cast("elder", 64, trait.devout | trait.pragmatic);
  const miller = cast("miller", 52, trait.pragmatic | trait.greedy);
  const baker = cast("baker", 33, trait.kind | trait.fearful, miller.id);
  cast("child", 12, trait.vengeful | trait.brave, baker.id).craft = "baker";
  cast("smith", 44, trait.curious | trait.brave);
  cast("guard", 29, trait.devout | trait.fearful);
  return people;
}

function peopleOf(
  world: World,
  draw: Draw,
  levels: readonly number[],
  size: number,
): Person[] {
  const people: Person[] = [];
  person(world, draw, people, { age: 55 + draw.next(16), role: "elder" });
  works.forEach((work, index) => {
    if ((levels[index] ?? 0) > 0)
      person(world, draw, people, {
        age: 22 + draw.next(29),
        role: keeperOf[work],
      });
  });
  person(world, draw, people, { age: 20 + draw.next(30), role: "farmer" });
  if (size >= 1)
    person(world, draw, people, { age: 15 + draw.next(4), role: "apprentice" });
  return people;
}

// A place that faded into legend and is walked into again is founded anew by the children of its people: other names, the same land.
export function foundSettlement(
  world: World,
  x: number,
  y: number,
): Settlement {
  const retold = world.legends.filter(
    (one) => one.x === x && one.y === y,
  ).length;
  const draw = drawFrom(hash(world.seed, x, y, 13 + retold));
  const size = settlementSize(world.seed, x, y);
  const levels = [...(worksBySize[size] ?? worksBySize[0] ?? [])];
  const population = (peopleBySize[size] ?? 40) + draw.next(20);
  const first = x === 0 && y === 0 && retold === 0;
  return {
    banditry: 3 + draw.next(6),
    blame: 0,
    blameBy: -1,
    built: [...levels],
    coin: 40 + size * 40 + draw.next(30),
    credit: 0,
    creditBy: -1,
    famines: 0,
    food: Math.trunc((population * 4) / 3),
    founded: world.week,
    golden: false,
    lastVisit: world.week,
    name: placeName(world.seed, x, y),
    order: 55 + size * 5,
    people: first
      ? firstPeople(world, draw)
      : peopleOf(world, draw, levels, size),
    population,
    prosperity: 50,
    ruins: levels.map(() => 0),
    scars: levels.map(() => -1),
    size,
    unrest: 8 + draw.next(8),
    works: levels,
    tunnel: 0,
    tunnelBy: -1,
    tunnelWeek: world.week,
    x,
    y,
  };
}

// The settlement at a chunk, if the wanderer knows it.
export const knownAt = (
  world: World,
  x: number,
  y: number,
): Settlement | undefined =>
  world.known.find((place) => place.x === x && place.y === y);

export const here = (world: World): Settlement | undefined =>
  world.climb.band > 0 ? undefined : knownAt(world, world.x, world.y);

// Where a person lives now, and the person.
export function findPerson(
  world: World,
  id: number,
): { readonly person: Person; readonly place: Settlement } | null {
  for (const place of world.known) {
    const found = place.people.find((one) => one.id === id);
    if (found !== undefined) return { person: found, place };
  }
  return null;
}

// Walks into a chunk: a settlement there is founded the first time and becomes the newest known one. Over the limit, the settlement the
// wanderer has been away from longest fades into legend (its name and how it fared), and the rules stop simulating it.
export function enter(
  world: World,
): { readonly place: Settlement; readonly first: boolean } | null {
  if (!hasSettlement(world.seed, world.x, world.y)) return null;
  const known = knownAt(world, world.x, world.y);
  if (known !== undefined) {
    known.lastVisit = world.week;
    return { first: false, place: known };
  }
  const place = foundSettlement(world, world.x, world.y);
  world.known.push(place);
  world.counters.visited += 1;
  if (world.known.length > maxKnown) {
    const faded = world.known.reduce((oldest, one) =>
      one.lastVisit < oldest.lastVisit ? one : oldest,
    );
    world.known = world.known.filter((one) => one !== faded);
    world.legends.push({
      name: faded.name,
      prosperity: faded.prosperity,
      x: faded.x,
      y: faded.y,
    });
    if (world.legends.length > maxLegends) world.legends.shift();
  }
  return { first: true, place };
}

export const living = (place: Settlement): Person[] =>
  place.people.filter((one) => one.alive && !one.exiled);
