import { hash } from "./noise.ts";

// Names for places, people and the wanderer's house, made from syllables. They are original words, chosen by hashing the seed with what
// is being named, so the same seed always names the same place the same way.
const placeHeads = [
  "Ash",
  "Bel",
  "Cor",
  "Dun",
  "Elm",
  "Fen",
  "Gal",
  "Har",
  "Ivo",
  "Kel",
  "Lor",
  "Mor",
  "Nor",
  "Oak",
  "Pel",
  "Quen",
  "Ros",
  "Sel",
  "Thorn",
  "Ul",
  "Vel",
  "Wyn",
  "Yar",
  "Zor",
] as const;
const placeTails = [
  "ford",
  "haven",
  "mere",
  "stead",
  "holm",
  "wick",
  "fall",
  "reach",
  "moor",
  "gate",
  "brook",
  "crest",
] as const;
const givenNames = [
  "Ama",
  "Bren",
  "Cael",
  "Dara",
  "Eli",
  "Fen",
  "Gwen",
  "Hal",
  "Ines",
  "Jun",
  "Kira",
  "Lio",
  "Mira",
  "Nell",
  "Oren",
  "Pia",
  "Quill",
  "Rhea",
  "Sol",
  "Tam",
  "Una",
  "Vesk",
  "Wren",
  "Yara",
  "Zev",
  "Ansel",
  "Bryn",
  "Corra",
  "Dov",
  "Esme",
  "Faro",
  "Ilse",
  "Joss",
  "Lune",
  "Maren",
  "Niko",
  "Odile",
  "Perrin",
  "Rook",
  "Saffi",
  "Teo",
  "Ulla",
  "Varo",
  "Wilma",
  "Ysolde",
  "Zana",
  "Aurel",
  "Briar",
] as const;
const houseNames = [
  "Veyl",
  "Ardent",
  "Cinder",
  "Morrow",
  "Hollin",
  "Sable",
  "Quarry",
  "Lark",
  "Tidewell",
  "Emberly",
  "Gale",
  "Ostrow",
] as const;

const of = (list: readonly string[], index: number): string =>
  list[index % list.length] ?? "";

export function placeName(seed: number, x: number, y: number): string {
  const h = hash(seed, x, y, 21);
  return of(placeHeads, h) + of(placeTails, h >>> 8);
}

export const personName = (seed: number, id: number): string =>
  of(givenNames, hash(seed, id, 0, 22));

export const houseName = (seed: number): string =>
  `House ${of(houseNames, hash(seed, 0, 0, 23))}`;

// The wanderer of each generation has a name of their own; the house's name stays.
export const wandererName = (seed: number, generation: number): string =>
  of(givenNames, hash(seed, generation, 1, 24));
