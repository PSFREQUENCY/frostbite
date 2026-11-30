import type { World } from "./types.ts";

// Every milestone this game can earn, each decided by the state of a chronicle alone (so a replay can decide it too). The ids are the
// ones in the game's manifest, which holds their words. Most are earned by what the world did in answer to the wanderer, not by a deed.
interface Milestone {
  readonly id: string;
  readonly met: (world: World) => boolean;
}

const summit = (peak: number) => (world: World) =>
  (world.counters.summits & (1 << peak)) !== 0;

export const milestones: readonly Milestone[] = [
  { id: "first-deed", met: (world) => world.counters.deeds >= 1 },
  { id: "wheel-turns", met: (world) => world.week >= 13 },
  { id: "kind-hand", met: (world) => world.counters.needsMet >= 1 },
  { id: "ash-on-the-wind", met: (world) => world.counters.sabotages >= 1 },
  { id: "pupil-rising", met: (world) => world.counters.pupils >= 1 },
  { id: "name-travels", met: (world) => world.counters.strangers >= 1 },
  { id: "blood-remembers", met: (world) => world.counters.inherited >= 1 },
  { id: "old-debts", met: (world) => world.counters.bandits >= 1 },
  { id: "debt-repaid", met: (world) => world.counters.mended >= 1 },
  { id: "decade-gone", met: (world) => world.week >= 520 },
  { id: "long-count", met: (world) => world.week >= 5_200 },
  { id: "line-continues", met: (world) => world.wanderer.generation >= 2 },
  { id: "third-of-the-line", met: (world) => world.wanderer.generation >= 3 },
  { id: "known-world", met: (world) => world.counters.visited >= 5 },
  { id: "base-camp", met: (world) => world.counters.bases !== 0 },
  { id: "above-the-clouds", met: (world) => world.counters.highestBand >= 4 },
  { id: "frozen-relic", met: (world) => world.counters.relics >= 1 },
  { id: "obsidian-echoes", met: summit(0) },
  { id: "solar-ash", met: summit(1) },
  { id: "verdant-whisper", met: summit(2) },
  { id: "new-age", met: (world) => world.counters.ages !== 0 },
  {
    id: "three-ages",
    met: (world) => world.directives.every((slot) => slot > 0),
  },
  { id: "golden-hour", met: (world) => world.counters.golden >= 1 },
  { id: "hundred-echoes", met: (world) => world.counters.echoes >= 100 },
  { id: "first-stretch", met: (world) => world.counters.dug >= 1 },
  { id: "the-long-way", met: (world) => world.counters.tunnelled >= 8 },
  { id: "empty-houses", met: (world) => world.counters.sheltered >= 1 },
  { id: "old-tunnel", met: (world) => world.counters.reopened >= 1 },
];

export const milestoneIds: readonly string[] = milestones.map(({ id }) => id);

export const earnedBy = (world: World): readonly string[] =>
  milestones.filter(({ met }) => met(world)).map(({ id }) => id);
