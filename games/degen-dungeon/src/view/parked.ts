import { Group } from "three";

import { block } from "../rules/constants.ts";
import { spots } from "../rules/places.ts";
import type { DayState, Left, Wheels } from "../rules/types.ts";
import { hash } from "./hash.ts";
import { doored, doorstep } from "./seats.ts";
import { createFleet, isCar, modelFor, paintOf, saltOf } from "./kits.ts";

// The rides parked along the kerbs (the rules' parked spots), each its own colour, parked along its street. One taken is gone from its
// kerb; one stepped off stays where the rules say it was left (the last six), its driver's door beside where the hero stood. Those with
// doors are parked with the driver's to the pavement, where the hero comes from, and it opens as they come up to it (`riding.ts`).
export interface Stands {
  readonly turn: number;
  readonly x: number;
  readonly z: number;
}
export interface Parked {
  readonly root: Group;
  show(
    day: DayState,
    x: number,
    z: number,
    heading: number,
    // One not to draw here, for it is shown with its door open or shutting.
    hidden?: string,
  ): void;
  // The colour of a parked ride, by its id, for the ride under the hero.
  paintOf(id: string): string;
  // Where a ride left on the street is drawn (metres) and which way it faces, by its id; and the same of any standing in the street.
  leftAt(id: string): Stands | undefined;
  standsAt(id: string): Stands | undefined;
  // The ride with a door whose driver's door the hero has come up to, if any.
  beside(day: DayState, x: number, z: number): Left | null;
}

// The rides that stand on the pavement's edge rather than in the parking lane.
export const kerbside = (ride: Wheels): boolean =>
  ride === "bike" || ride === "moto" || ride === "scooter";
const paints = [
  "#c8102e",
  "#0b5bd3",
  "#e8eaed",
  "#15171a",
  "#0f8f5a",
  "#d98a2b",
];
// A parked ride's own colour: a car's as such cars are painted, anything else's as it comes.
const colourOf = (ride: Wheels, id: string): string => {
  const model = modelFor(ride, id);
  const salt = saltOf(id);
  return isCar(model)
    ? paintOf(model, salt)
    : (paints[Math.floor(hash(salt, 5, 5) * paints.length)] ?? "#c8102e");
};
const parked = spots.flatMap((spot) => (spot.kind === "parked" ? [spot] : []));
const leftMost = 6;
// How near the driver's door the hero comes for it to open (metres).
const atDoor = 2.1;

// Where a parked ride is drawn (metres): anything with four wheels in the parking bays past the kerb, a scooter, bike or motorbike
// at the kerb's edge of the pavement, along its street (a north-south street when it stands east or west of the borough's middle).
export const drawnAt = (
  spot: Readonly<{ ride: Wheels; x: number; z: number }>,
): Stands => {
  const local = spot.x % block;
  const northSouth = Math.abs(local - block / 2) === 850;
  const inward = kerbside(spot.ride) ? 0.78 : spot.ride === "semi" ? 2.95 : 2.6;
  const side = northSouth
    ? Math.sign(local - block / 2)
    : Math.sign((spot.z % block) - block / 2);
  return {
    turn: northSouth
      ? doored(spot.ride) && side < 0
        ? Math.PI
        : 0
      : (doored(spot.ride) ? -side : 1) * (Math.PI / 2),
    x: spot.x / 100 - (northSouth ? side * inward : 0),
    z: spot.z / 100 - (northSouth ? 0 : side * inward),
  };
};

export function buildParked(): Parked {
  const root = new Group();
  root.name = "parked";
  const colours = new Map(
    parked.map(({ id, ride }) => [id, colourOf(ride, id)] as const),
  );
  const models = parked.map(({ id, ride }) => modelFor(ride, id));
  const fleet = createFleet("kerb", models, parked.length + leftMost);
  parked.forEach(({ id }, index) =>
    fleet.paint(index, colours.get(id) ?? "#c8102e", models[index]),
  );
  root.add(fleet.root);
  // Where each ride left on the street is drawn, by where it was left, worked out when it first appears: the hero stood at its door.
  const placed = new Map<string, Stands>();
  const keyOf = (ride: Left): string =>
    `${ride.id}@${String(ride.x)},${String(ride.z)}`;
  const leftAt = (id: string): Stands | undefined => {
    for (const [key, at] of placed) if (key.startsWith(`${id}@`)) return at;
    return undefined;
  };
  const standsAt = (id: string): Stands | undefined => {
    const spot = parked.find((each) => each.id === id);
    return leftAt(id) ?? (spot === undefined ? undefined : drawnAt(spot));
  };
  return {
    beside(day, x, z) {
      const taken = new Set(day.done);
      const reached = [
        ...parked.filter(({ id }) => !taken.has(id)),
        ...day.left,
      ].flatMap((one) => {
        const at = doored(one.ride) ? standsAt(one.id) : undefined;
        if (at === undefined) return [];
        const [across, along] = doorstep(one.ride);
        const gap = Math.hypot(
          at.x + Math.cos(at.turn) * across + Math.sin(at.turn) * along - x,
          at.z - Math.sin(at.turn) * across + Math.cos(at.turn) * along - z,
        );
        return gap < atDoor ? [{ gap, one }] : [];
      });
      const [first] = reached.sort((a, b) => a.gap - b.gap);
      return first === undefined
        ? null
        : {
            id: first.one.id,
            ride: first.one.ride,
            x: first.one.x,
            z: first.one.z,
          };
    },
    leftAt,
    paintOf: (id) => colours.get(id) ?? "#e0b341",
    root,
    standsAt,
    show(day, x, z, heading, hidden = "") {
      const taken = new Set(day.done);
      parked.forEach((spot, index) => {
        const gone = taken.has(spot.id) || spot.id === hidden;
        fleet.put(index, gone ? null : drawnAt(spot));
      });
      const keys = new Set(day.left.map(keyOf));
      for (const key of placed.keys()) if (!keys.has(key)) placed.delete(key);
      for (let slot = 0; slot < leftMost; slot += 1)
        fleet.put(parked.length + slot, null);
      let slot = parked.length;
      for (const ride of day.left) {
        const key = keyOf(ride);
        const away = kerbside(ride.ride) ? 0.7 : 1.35;
        const at = placed.get(key) ?? {
          turn: Math.PI / 2 - heading,
          x:
            (day.x === ride.x && day.z === ride.z ? x : ride.x / 100) -
            Math.sin(heading) * away,
          z:
            (day.x === ride.x && day.z === ride.z ? z : ride.z / 100) +
            Math.cos(heading) * away,
        };
        placed.set(key, at);
        if (ride.id === hidden) continue;
        fleet.paint(
          slot,
          colours.get(ride.id) ?? "#e0b341",
          modelFor(ride.ride, ride.id),
        );
        fleet.put(slot, at);
        slot += 1;
      }
      fleet.settle(x, z);
    },
  };
}
