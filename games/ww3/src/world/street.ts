// The hometown as a place to walk: a ring boulevard that goes all the way round and comes back to where it started, with one ring of
// curved fronts facing in from its outer pavement (home, the five stores, the park, the four gyms and the Genesis Shuttle), each with a
// door (the park's is its ring of standing stones, where the player meditates); a hover lane round the middle; and a plaza at the
// centre under the town's spire. Also the room inside a store or the home, and every spot where something can be done: a door, a
// neighbour to talk to, the counter, the TV, the bed, the way back out. The view builds the town from this, and the page walks it, so
// the two always agree. None of it is in the rules: walking decides nothing; going through a door makes the choice the Road records.

export type Where = "town" | "store" | "home";

export const storeNames = [
  "GM CAFÉ",
  "MEMPOOL ARCADE",
  "DRIP SHOP",
  "TAPE RENTAL",
  "BLOCK REALTY",
] as const;
export const gymSigns = [
  "POW GYM",
  "ZK DOJO",
  "CONTRACT LAB",
  "DANCE STUDIO",
] as const;

export interface Front {
  readonly kind: "home" | "store" | "park" | "gym" | "shuttle";
  // Which store or gym (0 for the others).
  readonly which: number;
  readonly sign: string;
}

export const fronts: readonly Front[] = [
  { kind: "home", sign: "HOME", which: 0 },
  ...storeNames.map((sign, which) => ({ kind: "store" as const, sign, which })),
  { kind: "park", sign: "HODL PARK", which: 0 },
  ...gymSigns.map((sign, which) => ({ kind: "gym" as const, sign, which })),
  { kind: "shuttle", sign: "GENESIS SHUTTLE", which: 0 },
];

// The ring: the fronts' faces on a circle this far out, the pavement in front of them, the hover lane, the inner pavement and the
// plaza. Distances are metres from the centre.
export const ring = {
  doors: 20.6,
  facade: 22,
  inner: 6,
  lane: 16,
  outer: 21.4,
  plaza: 10,
} as const;
const step = (Math.PI * 2) / fronts.length;

// The angle of a front's middle (home faces the camera's first view, at the bottom of the map).
export const frontAngle = (at: number): number => Math.PI / 2 + at * step;
export const frontSpan = step * 0.8;
export const toRing = (
  angle: number,
  radius: number,
): readonly [number, number] =>
  [Math.cos(angle) * radius, Math.sin(angle) * radius] as const;
export const doorAt = (at: number): readonly [number, number] =>
  toRing(frontAngle(at), ring.doors);
export const frontOf = (kind: Front["kind"], which: number): number =>
  fronts.findIndex((front) => front.kind === kind && front.which === which);

export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

// The rooms, as boxes; the town is the ring between `ring.inner` and `ring.outer`.
export const rooms: Readonly<Record<Exclude<Where, "town">, Bounds>> = {
  home: { maxX: 5.8, maxZ: 4.4, minX: -5.8, minZ: -1.2 },
  store: { maxX: 5.6, maxZ: 4.4, minX: -5.6, minZ: -1.6 },
};

// Where the hometown's three neighbours stand on the pavement, between the fronts: by the café, by the Tape Rental's TVs, by the gyms.
export const neighbourSpots: readonly (readonly [number, number])[] = [
  1, 4, 8,
].map((at) => toRing(frontAngle(at) + step / 2, ring.doors - 0.4));

export type Spot =
  | { readonly kind: "front"; readonly at: number }
  | { readonly kind: "neighbour"; readonly at: number }
  | { readonly kind: "counter" }
  | { readonly kind: "tv" }
  | { readonly kind: "bed" }
  | { readonly kind: "exit" };

// Every spot in a place: what it is, where, and how near counts as at it.
export function spotsIn(
  where: Where,
): readonly (readonly [Spot, number, number, number])[] {
  if (where === "town")
    return [
      ...fronts.map(
        (_, at) => [{ at, kind: "front" }, ...doorAt(at), 1.7] as const,
      ),
      ...neighbourSpots.map(
        ([x, z], at) => [{ at, kind: "neighbour" }, x, z, 1.6] as const,
      ),
    ];
  const out = [[{ kind: "exit" }, 0, 4.2, 1.3]] as const;
  if (where === "store") return [[{ kind: "counter" }, 2.6, -1.4, 1.5], ...out];
  return [
    [{ kind: "tv" }, -0.2, -1.0, 1.5],
    [{ kind: "bed" }, -4, -0.9, 1.6],
    ...out,
  ];
}

// The spot nearest (x, z) within its reach, if any.
export function spotAt(where: Where, x: number, z: number): Spot | null {
  let best: Spot | null = null;
  let bestDistance = Infinity;
  for (const [spot, sx, sz, reach] of spotsIn(where)) {
    const distance = Math.hypot(sx - x, sz - z);
    if (distance <= reach && distance < bestDistance) {
      best = spot;
      bestDistance = distance;
    }
  }
  return best;
}

// The shortest turn from angle `a` to angle `b`, -π to π.
export function turnTo(a: number, b: number): number {
  let delta = (b - a) % (Math.PI * 2);
  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;
  return delta;
}
