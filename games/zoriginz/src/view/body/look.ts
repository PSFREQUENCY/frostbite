import { Color } from "three";

import { hash } from "../../rules/noise.ts";
import type { Person, Role } from "../../rules/types.ts";
import type { HeadShape } from "./sculpt.ts";
import type { Region } from "./shape.ts";

// How a person looks: drawn from who they are (their craft, their years) and from a hash of the chronicle's seed and their id, so the
// same soul looks the same every time and on every machine. Skin tones run deep to light, with most of the range in the deep and the
// brown; hair is coily, worn in puffs, an afro, locs, a bun, a close crop or under a wrap.
export type HairStyle =
  "afro" | "bald" | "bun" | "crop" | "locs" | "puffs" | "wrap";
export type Age = "adult" | "child" | "elder";

export interface Look {
  readonly age: Age;
  // The shape of the head and face (see sculpt.ts): grown faces long with a jaw and a chin, children's round and full in the cheek.
  readonly face: HeadShape;
  readonly apron: string | null;
  readonly beard: boolean;
  readonly broad: number;
  readonly cape: string | null;
  readonly colours: Readonly<Record<Region, string>>;
  readonly eyes: string;
  readonly feminine: number;
  readonly hair: HairStyle;
  readonly hairColour: string;
  readonly height: number;
  readonly lips: string;
  readonly robe: string | null;
  readonly skin: string;
  readonly wrap: string;
}

const skins = [
  "#3a2117",
  "#44271a",
  "#4f2d1f",
  "#5c3524",
  "#6d402b",
  "#7e4b33",
  "#8f583c",
  "#a06646",
  "#b47652",
  "#c88a62",
] as const;
const hairs = ["#120d0b", "#1c1410", "#2a1d15", "#3a2618"] as const;
const greys = ["#8f8a84", "#b4aea6", "#d2ccc4"] as const;
const brights = [
  "#d9a13a",
  "#3f7f8f",
  "#c45a3c",
  "#6aa05a",
  "#b0567a",
  "#e0c25a",
] as const;

// What each craft wears: the shirt, the trousers, an accent (cuffs, collar, wrap) and, for some, an apron or a robe.
const dress: Readonly<
  Record<Role, readonly [string, string, string, string | null, string | null]>
> = {
  apprentice: ["#8f6f9a", "#5a4a3c", "#d8b04a", null, null],
  baker: ["#e6dcc6", "#6e5a44", "#b8865b", "#efe6d2", null],
  bandit: ["#3b3533", "#2e2a28", "#7a2e2a", null, null],
  builder: ["#a3683a", "#4d4a44", "#d0a060", "#6b4a2e", null],
  child: ["#d9a13a", "#3f7f8f", "#c45a3c", null, null],
  elder: ["#7a5a8a", "#4e4a5a", "#d8c27a", null, "#6b4f7a"],
  farmer: ["#7d8b4a", "#6b5135", "#c9a35a", null, null],
  guard: ["#5a5f3a", "#4a4436", "#8b9096", null, null],
  keeper: ["#c77b2a", "#7a4a1a", "#e8c46a", null, "#b8692a"],
  merchant: ["#3c4a7a", "#4a3b5c", "#c9962f", null, null],
  miller: ["#cfc3a8", "#7a6a54", "#9c8a6a", "#e4dccb", null],
  smith: ["#5b4636", "#3e3430", "#c0703a", "#4a3020", null],
};

const shade = (hex: string, by: number): string => {
  const colour = new Color(hex);
  return `#${(by >= 0 ? colour.lerp(new Color("#ffffff"), by) : colour.lerp(new Color("#000000"), -by)).getHexString()}`;
};

// A roll from 0 to 1 for a seed, a soul and a purpose.
const roll = (seed: number, id: number, salt: number): number =>
  hash(seed, id, 17, salt) / 4_294_967_296;
const choose = <T>(list: readonly [T, ...T[]], at: number): T =>
  list[Math.min(list.length - 1, Math.floor(at * list.length))] ?? list[0];

// A face for a person: its fullness, length, jaw and chin from who they are, varied by the seed.
function faceOf(
  seed: number,
  id: number,
  age: Age,
  feminine: number,
): HeadShape {
  const at = (salt: number): number => roll(seed, id, 20 + salt);
  if (age === "child")
    return {
      cheeks: 0.6 + at(0) * 0.3,
      chin: 0.9 + at(1) * 0.08,
      jaw: 0.3 + at(2) * 0.15,
      point: 0.35 + at(3) * 0.1,
      wide: 0.88 + at(4) * 0.02,
      young: 0.7 + at(5) * 0.3,
    };
  const soft = feminine > 0.5;
  return {
    cheeks: 0.12 + at(0) * 0.2 + (age === "elder" ? 0.06 : 0),
    chin: (soft ? 1.05 : 1.09) + at(1) * 0.06,
    jaw: soft ? 0.2 + at(2) * 0.2 : 0.55 + at(2) * 0.25,
    point: soft ? 0.5 + at(3) * 0.35 : 0.12 + at(3) * 0.25,
    wide: 0.8 + at(4) * 0.08,
    young: 0,
  };
}

function clothes(
  seed: number,
  id: number,
  role: Role,
  skin: string,
  longSleeves: boolean,
): Record<Region, string> {
  const [upperBase, lowerBase, accent] = dress[role];
  const tint = (roll(seed, id, 9) - 0.5) * 0.24;
  const upper =
    role === "child"
      ? choose(brights, roll(seed, id, 10))
      : shade(upperBase, tint);
  const lower =
    role === "child"
      ? choose(brights, roll(seed, id, 11))
      : shade(lowerBase, tint * 0.6);
  return {
    belt: shade("#4a3020", tint * 0.5),
    boots: shade("#2f241c", tint * 0.4),
    collar: shade(accent, -0.1),
    cuff: longSleeves ? shade(upper, -0.18) : shade("#5a3b26", tint),
    forearm: longSleeves ? upper : skin,
    shin: lower,
    shirt: upper,
    skin,
    sleeve: upper,
    trousers: lower,
  };
}

export const ageOf = (person: Person, week: number): Age => {
  const years = Math.floor((week - person.born) / 52);
  return person.role === "child" || years < 13
    ? "child"
    : person.role === "elder" || years >= 60
      ? "elder"
      : "adult";
};

export function lookOf(seed: number, person: Person, week: number): Look {
  const id = person.id;
  const age = ageOf(person, week);
  const feminine = roll(seed, id, 1) < 0.5 ? 1 : 0;
  const skin = choose(skins, roll(seed, id, 2) ** 1.6);
  const style = roll(seed, id, 3);
  const hair: HairStyle =
    age === "child"
      ? feminine === 1
        ? choose(["puffs", "puffs", "afro", "bun"] as const, style)
        : choose(["crop", "afro", "crop"] as const, style)
      : age === "elder"
        ? feminine === 1
          ? choose(["wrap", "wrap", "bun", "crop"] as const, style)
          : choose(["crop", "bald", "crop"] as const, style)
        : feminine === 1
          ? choose(["puffs", "afro", "locs", "bun", "wrap"] as const, style)
          : choose(["crop", "afro", "locs", "bald", "crop"] as const, style);
  const heavy =
    person.role === "smith" ||
    person.role === "guard" ||
    person.role === "builder"
      ? 0.45
      : 0;
  const [, , accent, apron, robe] = dress[person.role];
  return {
    age,
    apron,
    face: faceOf(seed, id, age, age === "child" ? 0 : feminine),
    beard: feminine === 0 && age !== "child" && roll(seed, id, 4) < 0.55,
    broad:
      age === "child" ? 0 : Math.min(1, roll(seed, id, 5) * 1.3 - 0.45 + heavy),
    cape: null,
    colours: clothes(
      seed,
      id,
      person.role,
      skin,
      age === "elder" || roll(seed, id, 6) < 0.6,
    ),
    eyes: choose(
      ["#2a170c", "#3a2414", "#1d120a", "#4a3220"] as const,
      roll(seed, id, 7),
    ),
    feminine: age === "child" ? 0 : feminine,
    hair,
    hairColour:
      age === "elder"
        ? choose(greys, roll(seed, id, 8))
        : choose(hairs, roll(seed, id, 8)),
    height:
      (age === "child" ? 0.92 : feminine === 1 ? 0.92 : 0.97) +
      roll(seed, id, 12) * 0.1,
    lips: shade(skin, -0.18),
    robe:
      age === "elder" || person.role === "keeper"
        ? (robe ?? shade(accent, -0.3))
        : null,
    skin,
    wrap: shade(accent, -0.05),
  };
}

// The wanderer of each generation of the line: a traveller's teal shirt, a rust cloak and an amber trim; the hair changes with the heir.
export function wandererLook(seed: number, generation: number): Look {
  const id = 1_000_000 + generation;
  const feminine = roll(seed, id, 1) < 0.5 ? 1 : 0;
  const skin = choose(skins, roll(seed, id, 2) ** 1.4);
  const colours = clothes(seed, id, "merchant", skin, true);
  return {
    age: "adult",
    apron: null,
    face: faceOf(seed, id, "adult", feminine),
    beard: feminine === 0 && roll(seed, id, 4) < 0.5,
    broad: 0.15,
    cape: "#7a3b2a",
    colours: {
      ...colours,
      collar: "#d89a3a",
      cuff: "#d89a3a",
      shin: "#4e3d2f",
      shirt: "#2f5566",
      sleeve: "#2f5566",
      forearm: "#2f5566",
      trousers: "#4e3d2f",
    },
    eyes: "#2a170c",
    feminine,
    hair:
      feminine === 1
        ? choose(["puffs", "locs", "afro"] as const, roll(seed, id, 3))
        : choose(["locs", "crop", "afro"] as const, roll(seed, id, 3)),
    hairColour: choose(hairs, roll(seed, id, 8)),
    height: feminine === 1 ? 0.97 : 1.02,
    lips: shade(skin, -0.18),
    robe: null,
    skin,
    wrap: "#d89a3a",
  };
}
