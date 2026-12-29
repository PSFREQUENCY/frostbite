import type { Scene } from "three";

import { gather, type Gathered } from "./crowd-people.ts";
import type { PersonId } from "./people/town.ts";
import { personAt } from "./townsfolk.ts";

// Further off than the real people near the hero, the same people again, made coarse (`crowd-people.ts`): each place's own person in
// their own top, so walking up to one only sharpens them. The kinds go in the crowd's order.
const kinds: readonly PersonId[] = ["ama", "kojo", "dayo", "rosa"];
const tops: Readonly<Record<PersonId, string>> = {
  ama: "#ff5d9e",
  dayo: "#56f5a6",
  kojo: "#2f6fb5",
  rosa: "#3fd0c9",
};
const eachFar = 8;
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

// Draws the people at the places in sight but not near enough to be drawn whole, the nearest of each kind first.
export function createFarPeople(
  scene: Scene,
): (far: readonly Far[], seconds: number) => void {
  let distant: Gathered | null = null;
  return (far, seconds) => {
    if (distant === null) {
      if (far.length === 0) return;
      distant = gather(eachFar * kinds.length);
      scene.add(distant.company.group);
    }
    const crowd = distant;
    kinds.forEach((person, kind) => {
      far
        .filter(({ id }) => personAt(id) === person)
        .sort((a, b) => a.gap - b.gap)
        .slice(0, eachFar)
        .forEach((one, slot) => {
          const move = one.talking && !one.still ? "answer" : "standEasy";
          crowd.put(
            slot * kinds.length + kind,
            one.x,
            one.y,
            one.z,
            one.turn,
            null,
            1,
            tops[person],
            {
              at: one.still ? 0 : seconds + slot,
              move,
            },
          );
        });
    });
    crowd.company.show(
      kinds.map(
        (person) => far.filter(({ id }) => personAt(id) === person).length,
      ),
    );
    crowd.company.settle();
  };
}
