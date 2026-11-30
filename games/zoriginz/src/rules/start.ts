import { startState } from "@frostbite/game-sdk/seeded";

import { chunkKey } from "./chunks.ts";
import { record } from "./ledger.ts";
import { houseName } from "./names.ts";
import { enter } from "./settlements.ts";
import type { Person, Settlement, World } from "./types.ts";
import { firstWanderer } from "./wanderer.ts";

// A new chronicle: Year 1, spring, a twenty-year-old wanderer of a new house standing in the first village, which knows nothing of them.
export function startWorld(seed: number): World {
  const world: World = {
    cause: null,
    climb: { band: 0, peak: -1 },
    communion: null,
    counters: {
      ages: 0,
      ambition: 0,
      bandits: 0,
      bases: 0,
      bribes: 0,
      cruelty: 0,
      deeds: 0,
      dug: 0,
      echoes: 0,
      golden: 0,
      highestBand: 0,
      inherited: 0,
      kindness: 0,
      mended: 0,
      needsMet: 0,
      protects: 0,
      pupils: 0,
      relics: 0,
      reopened: 0,
      sabotages: 0,
      sheltered: 0,
      strangers: 0,
      summits: 0,
      taught: 0,
      trades: 0,
      tunnelled: 0,
      visited: 0,
      walked: 0,
    },
    directives: [0, 0, 0],
    echoed: [],
    ended: false,
    explored: [chunkKey(0, 0)],
    fame: 0,
    heading: 0,
    house: houseName(seed),
    infamy: 0,
    known: [],
    lastDeed: -1,
    ledger: [],
    legends: [],
    moves: 0,
    nextEntry: 0,
    nextPerson: 0,
    relics: [],
    rng: startState(seed),
    seed: seed >>> 0,
    standoff: -1,
    wanderer: {
      born: 0,
      coin: 0,
      composure: 0,
      dies: 0,
      endurance: 0,
      generation: 1,
      heirlooms: [],
      lanterns: 0,
      name: "",
      navigation: 0,
      pitons: 0,
      provisions: 0,
      rope: 0,
      warmth: 0,
    },
    week: 0,
    x: 0,
    y: 0,
  };
  world.wanderer = firstWanderer(world);
  const first = enter(world);
  record(world, {
    kind: "arrive",
    place: first?.place.name ?? "",
    who: world.wanderer.name,
  });
  return world;
}

const clonePerson = (person: Person): Person => ({ ...person });

const clonePlace = (place: Settlement): Settlement => ({
  ...place,
  built: [...place.built],
  people: place.people.map(clonePerson),
  ruins: [...place.ruins],
  scars: [...place.scars],
  works: [...place.works],
});

// A copy deep enough that changing it never changes the original (entries, legends and relics are never changed, only replaced).
export function cloneWorld(world: World): World {
  return {
    ...world,
    climb: { ...world.climb },
    communion:
      world.communion === null
        ? null
        : {
            answers: [...world.communion.answers],
            archon: world.communion.archon,
            asked: [...world.communion.asked],
          },
    counters: { ...world.counters },
    directives: [...world.directives],
    echoed: [...world.echoed],
    explored: [...world.explored],
    known: world.known.map(clonePlace),
    ledger: [...world.ledger],
    legends: [...world.legends],
    relics: [...world.relics],
    wanderer: { ...world.wanderer, heirlooms: [...world.wanderer.heirlooms] },
  };
}
