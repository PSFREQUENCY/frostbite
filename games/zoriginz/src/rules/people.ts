import { weeksPerYear } from "./constants.ts";
import type { Draw } from "./noise.ts";
import {
  trait,
  type Good,
  type Need,
  type Person,
  type Role,
  type Work,
  type World,
} from "./types.ts";

// The people of the world: how a person is made, what they are like, and the small questions the rules ask about them.
const traitBits = Object.values(trait);

// Two different traits, never both brave and fearful.
export function traitsFrom(draw: Draw): number {
  const first = traitBits[draw.next(traitBits.length)] ?? trait.pragmatic;
  let second = traitBits[draw.next(traitBits.length)] ?? trait.kind;
  if (second === first)
    second = first === trait.kind ? trait.curious : trait.kind;
  if ((first | second) === (trait.brave | trait.fearful))
    second = trait.curious;
  return first | second;
}

export function needFrom(draw: Draw): { need: Need; needAmount: number } {
  const roll = draw.next(10);
  if (roll < 3) return { need: "coin", needAmount: 20 + draw.next(41) };
  if (roll < 5) return { need: "food", needAmount: 6 + draw.next(13) };
  if (roll === 5) return { need: "safety", needAmount: 0 };
  if (roll === 6) return { need: "knowledge", needAmount: 0 };
  return { need: "none", needAmount: 0 };
}

export const has = (person: Person, bit: number): boolean =>
  (person.traits & bit) !== 0;

export const ageOf = (person: Person, week: number): number =>
  Math.floor((week - person.born) / weeksPerYear);

export const isAdult = (person: Person, week: number): boolean =>
  person.alive &&
  !person.exiled &&
  person.role !== "child" &&
  ageOf(person, week) >= 16;

export interface PersonShape {
  readonly age: number;
  readonly name: string;
  readonly parent: number;
  readonly role: Role;
  readonly traits: number;
}

// A new person, `age` years old now, with a span of 55 to 84 years.
export function makePerson(
  world: World,
  draw: Draw,
  shape: PersonShape,
): Person {
  const born = world.week - shape.age * weeksPerYear - draw.next(weeksPerYear);
  const { need, needAmount } = needFrom(draw);
  const id = world.nextPerson;
  world.nextPerson += 1;
  return {
    alive: true,
    born,
    chest: 0,
    craft: shape.role === "child" ? "farmer" : shape.role,
    dies: born + (55 + draw.next(30)) * weeksPerYear,
    exiled: false,
    fear: 0,
    grudge: 0,
    heard: Math.min(100, Math.trunc((world.fame + world.infamy) / 4)),
    heirloom: draw.next(3) === 0 ? id : -1,
    id,
    lastStandoff: -1_000_000,
    leader: false,
    met: false,
    name: shape.name,
    need,
    needAmount,
    parent: shape.parent,
    role: shape.role,
    taught: 0,
    taughtBy: -1,
    traits: shape.traits,
    trust: Math.max(
      -40,
      Math.min(40, Math.trunc((world.fame - world.infamy) / 4)),
    ),
    wrongedBy: -1,
  };
}

// Who keeps each of the works.
export const keeperOf: Readonly<Record<Work, Role>> = {
  forge: "smith",
  granary: "baker",
  market: "merchant",
  mill: "miller",
  shrine: "keeper",
  watch: "guard",
};

// What each kind of person sells.
export const sells: Readonly<Partial<Record<Role, readonly Good[]>>> = {
  baker: ["provisions"],
  builder: ["rope"],
  farmer: ["provisions"],
  keeper: ["lantern"],
  merchant: ["provisions", "warmth", "rope", "lantern"],
  miller: ["provisions"],
  smith: ["pitons", "rope"],
};

export const clamp = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));
