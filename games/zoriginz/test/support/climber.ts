import { chunkKey, peakAt, peaks } from "../../src/rules/chunks.ts";
import type { here } from "../../src/rules/settlements.ts";
import type { Good, World } from "../../src/rules/types.ts";

// The climber's turn: at home it grows its composure (needs met, lessons) and endurance (standing watch, which pays), then walks new
// country until it can find its way anywhere (navigation), coming back to markets for bread; then it goes up the first peak without a
// rope, is driven back from the third band and leaves its warmth in the ice; then it buys its gear and climbs every peak to the summit,
// finding what it left on the way. Answers true if it did something.
export interface Moves {
  readonly act: (verb: string, target: number, good?: string) => boolean;
  readonly buy: (good: Good) => boolean;
  readonly climb: (dir: 1 | -1) => boolean;
  readonly walk: (dir: number) => boolean;
}

interface Spot {
  readonly x: number;
  readonly y: number;
}

interface Market extends Spot {
  readonly goods: ReadonlySet<Good>;
}

const enough = 62;
const toward = (world: World, x: number, y: number): number => {
  const dx = Math.sign(x - world.x);
  const dy = Math.sign(y - world.y);
  return (
    [
      [7, 0, 1],
      [6, 0, 2],
      [5, 4, 3],
    ][dy + 1]?.[dx + 1] ?? 0
  );
};
const steps = [
  [0, -1],
  [1, -1],
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
] as const;
const far = (a: Spot, b: Spot): number =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

export function climber(
  world: World,
  place: ReturnType<typeof here>,
  people: readonly { readonly id: number; readonly need: string }[],
  moves: Moves,
  markets: readonly Market[],
  count: () => number,
): boolean {
  const w = world.wanderer;
  const { act, buy, climb, walk } = moves;
  const skilled = w.composure >= enough && w.endurance >= enough;
  const found = w.navigation >= enough;
  const rope = w.rope > 0;
  const left = world.relics.length > 0 || world.counters.relics > 0;
  const peak = [0, 1, 2].find(
    (one) => (world.counters.summits & (1 << one)) === 0,
  );
  const base = peaks(world.seed)[left ? (peak ?? 0) : 0] ?? { x: 0, y: 0 };
  // Enough bread for the road left to the peak's foot and the climb.
  const geared =
    rope &&
    w.pitons >= 2 &&
    w.lanterns >= 1 &&
    w.warmth >= 12 + Math.min(4, far(base, world)) &&
    w.provisions >= Math.min(66, 20 + 2 * far(base, world));
  // The nearest market that sells a good (any market for bread), or null.
  const shop = (good: Good): Market | null =>
    markets
      .filter((one) => one.goods.has(good))
      .reduce<Market | null>(
        (best, one) =>
          best === null || far(one, world) < far(best, world) ? one : best,
        null,
      );
  const sold = (good: Good): boolean =>
    place !== undefined &&
    markets.some(
      (one) => one.x === world.x && one.y === world.y && one.goods.has(good),
    );
  // Bread is bought up to a full pack at any market on the way, but only walked back for when it runs low.
  // For the road to a peak (twenty chunks and more) and the climb, a pack of sixty; for walking near home, fourteen.
  const full = found && skilled ? 70 : 14;
  const bread =
    w.provisions < (found && skilled && !left ? 12 : 4) ||
    (w.provisions < full && sold("provisions"));
  const want: Good | null = bread
    ? "provisions"
    : !found || !left
      ? null
      : !rope
        ? "rope"
        : w.pitons < 2
          ? "pitons"
          : w.lanterns < 1
            ? "lantern"
            : w.warmth < (sold("warmth") ? 18 : 8)
              ? "warmth"
              : null;
  if (place !== undefined) {
    const needy = people.find((one) => one.need !== "none");
    if (
      w.composure < enough &&
      ((needy !== undefined && act("offer", needy.id)) ||
        people.some((one) => act("teach", one.id)))
    )
      return true;
    if ((w.endurance < enough || w.coin < 40) && act("protect", -7))
      return true;
    if (
      want !== null &&
      sold(want) &&
      (buy(want) || (w.coin < 40 && act("protect", -7)))
    )
      return true;
  }
  if (want !== null && skilled && (found || want === "provisions")) {
    const market = shop(want);
    if (market !== null && far(market, world) > 0)
      return walk(toward(world, market.x, market.y));
  }
  if (!skilled) return false;
  if (!found) {
    // New country, in a widening ring round where the wanderer is; back to the nearest market when the bread runs low.
    const baker = shop("provisions");
    if (w.provisions < 4 && baker !== null && far(baker, world) > 0)
      return walk(toward(world, baker.x, baker.y));
    // New country within nine chunks of the first village (so the markets it learns are ones it can come back to).
    const fresh = steps.findIndex(
      ([dx, dy]) =>
        Math.max(Math.abs(world.x + dx), Math.abs(world.y + dy)) <= 9 &&
        !world.explored.includes(chunkKey(world.x + dx, world.y + dy)),
    );
    return walk(
      fresh >= 0
        ? fresh
        : Math.max(Math.abs(world.x), Math.abs(world.y)) > 6
          ? toward(world, 0, 0)
          : count() % 8,
    );
  }
  if (peak === undefined) {
    // Every summit stood on: a long life of good deeds from market to market, whose echoes come back for years.
    const next = markets[count() % Math.max(1, markets.length)];
    if (place !== undefined && count() % 7 !== 0) {
      const needy = people.find((one) => one.need !== "none");
      return (
        (needy !== undefined && act("offer", needy.id)) ||
        people.some((one) => act("teach", one.id)) ||
        act("protect", -7)
      );
    }
    return (
      next !== undefined &&
      far(next, world) > 0 &&
      walk(toward(world, next.x, next.y))
    );
  }
  const ready = left ? geared : w.provisions >= 10 && !rope;
  // Short of something no market known sells: walk on into new country to find one.
  if (!ready)
    return walk(
      steps.findIndex(
        ([dx, dy]) =>
          !world.explored.includes(chunkKey(world.x + dx, world.y + dy)),
      ) >= 0
        ? steps.findIndex(
            ([dx, dy]) =>
              !world.explored.includes(chunkKey(world.x + dx, world.y + dy)),
          )
        : count() % 8,
    );
  if (
    peakAt(world.seed, world.x, world.y) >= 0 &&
    world.x === base.x &&
    world.y === base.y
  )
    return climb(1);
  return walk(toward(world, base.x, base.y));
}
