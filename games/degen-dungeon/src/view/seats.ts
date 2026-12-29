import type { Ride } from "../rules/types.ts";
import { modelFor } from "./kits.ts";
import type { KitName } from "./kit/kit.ts";
import type { Seat } from "./seat-pose.ts";

// Where people ride on each ride, in the ride's own frame (metres: x across, with the driver's door on +x; y the height of the hips, or
// of the feet on a deck; z forward), and how they sit. A ride with fewer seats than people leaves the rest running alongside; a boat,
// a helicopter and a saucer carry everyone standing on board.
export interface Place {
  // How far the roof is over the seat (metres), where there is one.
  readonly room?: number;
  readonly seat: Seat;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const sit = (
  x: number,
  y: number,
  z: number,
  seat: Seat = "seat",
  room?: number,
): Place => ({
  ...(room === undefined ? {} : { room }),
  seat,
  x,
  y,
  z,
});
const pair = (y: number, z: number, room: number, x = 0.38): Place[] => [
  sit(x, y, z, "seat", room),
  sit(-x, y, z, "seat", room),
];

const open: Readonly<Record<Exclude<Ride, "car" | "foot">, readonly Place[]>> =
  {
    bike: [sit(0, 0.95, -0.2, "pedal")],
    board: [sit(0, 0.16, 0, "board")],
    boat: [],
    heli: [],
    hover: pair(0.42, -0.3, 0.76),
    saucer: [],
    moto: [sit(0, 1.05, -0.22, "saddle"), sit(0, 1.08, -0.62, "saddle")],
    scooter: [sit(0, 0.33, -0.08, "deck")],
    semi: pair(1.86, 0.1, 1.22, 0.55),
    truck: [...pair(0.82, 0.16, 0.98), sit(0, 1.12, -1.5)],
    van: [
      ...pair(0.7, 0.45, 1.12),
      ...pair(0.7, -0.3, 1.12),
      ...pair(0.7, -1.05, 1.12),
    ],
  };
// Each kind of car has its own seats (`art/kit/cars.py` put them there), under its own roof.
const four = [...pair(0.52, -0.12, 0.82), ...pair(0.52, -0.84, 0.78)];
const cars: Readonly<Partial<Record<KitName, readonly Place[]>>> = {
  coupe: pair(0.4, -0.3, 0.7),
  suv: [...pair(0.72, -0.08, 0.98), ...pair(0.72, -0.9, 0.98)],
};
export const seatsOn = (
  ride: Exclude<Ride, "foot">,
  id: string,
): readonly Place[] =>
  ride === "car" ? (cars[modelFor(ride, id)] ?? four) : open[ride];

// How much of their own size someone keeps to fit in a seat: under the roof, inside the door and behind the glass, horns, hat and all.
// `sits` is how far they reach sitting down (metres): up from the hips, out to a side, and ahead.
export type Sits = readonly [up: number, out: number, ahead: number];
export const fitIn = ({ room }: Place, [up, out, ahead]: Sits): number =>
  room === undefined ? 1 : Math.min(1, room / up, 0.52 / out, 0.72 / ahead);

// The rides with a driver's door that swings open and shut as the hero gets in or out.
export const doored = (ride: Ride): boolean =>
  ride === "car" ||
  ride === "hover" ||
  ride === "semi" ||
  ride === "truck" ||
  ride === "van";
// Where someone stands at the open driver's door (metres, in the ride's own frame).
export const doorstep = (ride: Ride): readonly [x: number, z: number] =>
  ride === "semi"
    ? [1.75, 0.3]
    : ride === "van" || ride === "truck"
      ? [1.55, 0.5]
      : [1.45, 0];

// Getting in or out takes this long (seconds). The door is open by the time a hand could be on it, they are through it in the middle of
// that, and it shuts behind them.
export const doorLength = 1.5;
export const swing = (since: number): number =>
  since < 0 || since > doorLength
    ? 0
    : Math.min(1, since / 0.25, (doorLength - since) / 0.4);
// How far they are from standing at the open door to sitting inside (0 to 1), and the same the other way round getting out.
export const through = (since: number): number => {
  const part = Math.min(1, Math.max(0, (since - 0.45) / 0.55));
  return part * part * (3 - 2 * part);
};
