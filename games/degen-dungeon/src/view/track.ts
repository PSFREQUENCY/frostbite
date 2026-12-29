import { streetLevel } from "./ground/layout.ts";

// Where the Green Line runs (metres): a ring round the eight outer boroughs, 22 metres up, on a pylon every fifteen metres where there is
// pavement to stand one on.
export const ring = { east: 308, north: 93, south: 333, west: 68 } as const;
export const lap = 2 * (ring.east - ring.west + (ring.south - ring.north));

// Where a point that has gone `along` metres round the ring, clockwise from the north-west corner, stands.
export function onRing(along: number): readonly [number, number, number] {
  const wide = ring.east - ring.west;
  const tall = ring.south - ring.north;
  const at = ((along % lap) + lap) % lap;
  if (at < wide) return [ring.west + at, ring.north, 0];
  if (at < wide + tall) return [ring.east, ring.north + at - wide, Math.PI / 2];
  if (at < 2 * wide + tall)
    return [ring.east - (at - wide - tall), ring.south, Math.PI];
  return [ring.west, ring.south - (at - 2 * wide - tall), -Math.PI / 2];
}
export const pylons: readonly (readonly [number, number, number])[] =
  Array.from({ length: lap / 15 }, (_, k) => onRing(k * 15)).filter(
    ([x, z]) => streetLevel(x, z) === 0,
  );
