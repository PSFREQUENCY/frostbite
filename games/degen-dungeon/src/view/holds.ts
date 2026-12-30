import type { Ride } from "../rules/types.ts";
import type { KitName } from "./kit/kit.ts";
import { modelFor } from "./kits.ts";

// What there is to hold on each ride, in its own frame (metres: x across, the driver's side on +x; y up; z ahead), measured off the models
// (`art/kit/`): where the driver's two hands go, the left first, on the grips or on the steering wheel at ten to two; where their feet go
// on the pegs or the pedals; and the handle of the driver's door.
export type At = readonly [x: number, y: number, z: number];
export interface Holds {
  readonly feet?: readonly [At, At];
  readonly hands: readonly [At, At];
  // How far the palms are turned down onto what they hold: 1 on a bar, half that on a wheel.
  readonly palms: number;
}
const pair = (x: number, y: number, z: number): readonly [At, At] => [
  [x, y, z],
  [-x, y, z],
];
// A steering wheel by its middle and how wide and how steep it is.
const wheel = (
  [x, y, z]: At,
  wide = 0.17,
  high = 0.16,
  slope = 0.06,
): Holds => ({
  hands: [
    [x + wide * 0.94, y + high * 0.34, z - slope * 0.34],
    [x - wide * 0.94, y + high * 0.34, z - slope * 0.34],
  ],
  palms: 0.5,
});
const holds: Readonly<Partial<Record<KitName, Holds>>> = {
  bike: { hands: pair(0.3, 1.01, 0.215), palms: 1 },
  coupe: wheel([0.38, 0.66, 0.21]),
  hatch: wheel([0.38, 0.78, 0.34]),
  hover: wheel([0.38, 0.66, 0.61]),
  moto: {
    feet: pair(0.25, 0.42, -0.08),
    hands: pair(0.37, 1.135, 0.25),
    palms: 1,
  },
  saloon: wheel([0.38, 0.78, 0.32]),
  scooter: { hands: pair(0.225, 1.145, 0.39), palms: 1 },
  sedan: wheel([0.38, 0.78, 0.34]),
  semi: wheel([0.55, 2.2, 0.5], 0.23, 0.16, 0.16),
  suv: wheel([0.38, 0.98, 0.4]),
  taxi: wheel([0.38, 0.78, 0.34]),
  truck: wheel([0.38, 1.08, 0.74]),
  van: wheel([0.38, 0.96, 0.87]),
};
// The bike's pedals go round with it: their middle, how long the crank is, and how far the bike goes for each radian of it (metres).
const crank = { gear: 0.88, long: 0.165, y: 0.29, z: -0.06 };
export function holdsOf(
  ride: Exclude<Ride, "foot">,
  id: string,
  gone: number,
): Holds | null {
  const held = holds[modelFor(ride, id)];
  if (held === undefined || ride === "saucer") return null;
  if (ride !== "bike") return held;
  const turn = gone / crank.gear;
  const pedal = (side: 1 | -1): At => [
    side * 0.13,
    // (The ankle is over the pedal.)
    crank.y - side * crank.long * Math.cos(turn) + 0.1,
    crank.z - side * crank.long * Math.sin(turn) - 0.05,
  ];
  return { ...held, feet: [pedal(1), pedal(-1)] };
}

// Where each door has its hinge (the door's front edge) and its handle.
const doors: Readonly<
  Partial<
    Record<
      KitName,
      { readonly handle: At; readonly hinge: readonly [number, number] }
    >
  >
> = {
  coupe: { handle: [0.99, 0.7, -0.45], hinge: [0.98, 0.7] },
  hatch: { handle: [0.88, 0.79, -0.22], hinge: [0.87, 0.88] },
  hover: { handle: [1.04, 0.76, -0.45], hinge: [1.03, 0.7] },
  saloon: { handle: [0.98, 0.83, -0.2], hinge: [0.97, 1] },
  sedan: { handle: [0.93, 0.79, -0.16], hinge: [0.92, 0.98] },
  semi: { handle: [1.27, 1.98, 0.02], hinge: [1.27, 0.77] },
  suv: { handle: [1, 0.95, -0.12], hinge: [0.99, 0.95] },
  taxi: { handle: [0.93, 0.79, -0.16], hinge: [0.92, 0.98] },
  truck: { handle: [1.03, 1.01, 0.2], hinge: [1.02, 1.3] },
  van: { handle: [1.01, 0.9, 0.36], hinge: [1, 1.18] },
};
export const hingeOf = (model: KitName): readonly [number, number] | null =>
  doors[model]?.hinge ?? null;
// How far a door swings (radians), wide open.
export const swings = 1.15;
export function handleOf(
  ride: Exclude<Ride, "foot">,
  id: string,
  open: number,
): At | null {
  const door = doors[modelFor(ride, id)];
  if (door === undefined) return null;
  const [cos, sin] = [Math.cos(-swings * open), Math.sin(-swings * open)];
  const [x, z] = [
    door.handle[0] - door.hinge[0],
    door.handle[2] - door.hinge[1],
  ];
  return [
    door.hinge[0] + x * cos + z * sin,
    door.handle[1],
    door.hinge[1] - x * sin + z * cos,
  ];
}
