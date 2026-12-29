import type { KitName } from "./kit/kit.ts";
import { personIds, type PersonId } from "./people/town.ts";

// Who lives in Nakasato, in every hundred: 63 Black people, 6 each from Spain, India, Europe and the east of Asia, as many women as men, 3
// aliens, 3 animals, 3 HUSS trolls up from under the city, 3 rare creatures (unicorns and a snowman), and a robot. Whoever is numbered
// `who` is always the same one of them, and any hundred numbers in a row are exactly the city.
export type CreatureId =
  "alien" | "bear" | "cat" | "fox" | "robot" | "snowman" | "troll" | "unicorn";
export type FolkId = CreatureId | PersonId;
export const share: Readonly<Record<FolkId, number>> = {
  alien: 3,
  ama: 16,
  arjun: 3,
  bear: 1,
  cat: 1,
  conor: 3,
  dayo: 16,
  fox: 1,
  freya: 3,
  kenji: 3,
  kojo: 16,
  lucia: 3,
  mateo: 3,
  mei: 3,
  priya: 3,
  robot: 1,
  rosa: 15,
  snowman: 1,
  troll: 3,
  unicorn: 2,
};
export const creatures: Readonly<
  Record<
    CreatureId,
    {
      // Whose build it goes about in, how wide and tall it is for it, its hide, and its own head, or the whole of it (`art/kit/folk.py`).
      readonly body: PersonId | null;
      readonly head: KitName;
      readonly hide: string;
      readonly size: readonly [wide: number, tall: number];
      // Drawn on whose movements.
      readonly like: PersonId;
    }
  >
> = {
  alien: {
    body: "dayo",
    head: "head-alien",
    hide: "#8fd6b0",
    like: "dayo",
    size: [0.86, 0.9],
  },
  bear: {
    body: "kojo",
    head: "head-bear",
    hide: "#5b3b26",
    like: "kojo",
    size: [1.12, 1.02],
  },
  cat: {
    body: "ama",
    head: "head-cat",
    hide: "#8d8f97",
    like: "ama",
    size: [0.94, 0.94],
  },
  fox: {
    body: "dayo",
    head: "head-fox",
    hide: "#c8612a",
    like: "dayo",
    size: [0.94, 0.94],
  },
  robot: {
    body: "dayo",
    head: "head-robot",
    hide: "#b9c1cb",
    like: "dayo",
    size: [0.96, 0.95],
  },
  snowman: {
    body: null,
    head: "snowman",
    hide: "#f4f8fc",
    like: "kojo",
    size: [1, 1],
  },
  troll: {
    body: "kojo",
    head: "head-troll",
    hide: "#5f7f6c",
    like: "kojo",
    size: [1.24, 0.96],
  },
  unicorn: {
    body: "ama",
    head: "head-unicorn",
    hide: "#f2ecfa",
    like: "ama",
    size: [1, 1.04],
  },
};
export const folk: readonly FolkId[] = [
  ...personIds,
  "alien",
  "fox",
  "cat",
  "bear",
  "troll",
  "unicorn",
  "snowman",
  "robot",
];
export const isPerson = (id: FolkId): id is PersonId =>
  personIds.some((person) => person === id);

const hundred: readonly number[] = folk.flatMap((id, kind) =>
  Array.from({ length: share[id] }, () => kind),
);
const spread = (who: number): number => (((who * 37 + 11) % 100) + 100) % 100;
// Which of `folk` somebody is, by their number.
export const kindOfWho = (who: number): number => hundred[spread(who)] ?? 0;
// The same city, its people alone: for the places where somebody has something to say.
const human = hundred.filter((kind) => kind < personIds.length);
export const personOfWho = (who: number): PersonId =>
  personIds[human[Math.abs(who * 37 + 11) % human.length] ?? 0] ?? "ama";
