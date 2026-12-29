import type { Scene } from "three";

import { gather, type Gathered } from "./crowd-people.ts";
import { folk, kindOfWho } from "./folk.ts";
import { personIds, type PersonId } from "./people/town.ts";
import { personAt } from "./townsfolk.ts";

// Further off than the real people near the hero, the same people again, made coarse (`crowd-people.ts`): each place's own person in
// their own top, so walking up to one only sharpens them.
const tops: Readonly<Record<PersonId, string>> = {
  ama: "#ff5d9e",
  arjun: "#2f7d6b",
  conor: "#5d6b4a",
  dayo: "#56f5a6",
  freya: "#3a6ea5",
  kenji: "#23262e",
  kojo: "#2f6fb5",
  lucia: "#c8323c",
  mateo: "#e9e2d0",
  mei: "#efe6da",
  priya: "#e08a1e",
  rosa: "#3fd0c9",
};
const most = 32;
// Somebody's number in the crowd's count of the city, for a crowd to draw them as themselves.
const numbers = new Map<PersonId, number>(
  personIds.map((id) => [
    id,
    Array.from({ length: 100 }, (_, who) => who).find(
      (who) => folk[kindOfWho(who)] === id,
    ) ?? 0,
  ]),
);
export interface Far {
  readonly gap: number;
  readonly id: string;
  readonly still: boolean;
  readonly talking: boolean;
  readonly turn: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

// Draws the people at the places in sight but not near enough to be drawn whole, the nearest first.
export function createFarPeople(
  scene: Scene,
): (far: readonly Far[], seconds: number) => void {
  let distant: Gathered | null = null;
  return (far, seconds) => {
    if (distant === null) {
      if (far.length === 0) return;
      distant = gather(most);
      scene.add(distant.company.group);
    }
    const crowd = distant;
    [...far]
      .sort((a, b) => a.gap - b.gap)
      .slice(0, most)
      .forEach((one, slot) => {
        const person = personAt(one.id);
        crowd.add(
          numbers.get(person) ?? 0,
          one.x,
          one.y,
          one.z,
          one.turn,
          null,
          1,
          tops[person],
          {
            at: one.still ? 0 : seconds + slot,
            move: one.talking && !one.still ? "answer" : "standEasy",
          },
        );
      });
    crowd.settle();
  };
}
