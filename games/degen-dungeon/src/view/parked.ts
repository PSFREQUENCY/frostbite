import {
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";

import { block } from "../rules/constants.ts";
import { spots } from "../rules/places.ts";
import {
  motors,
  type DayState,
  type Left,
  type Wheels,
} from "../rules/types.ts";
import { hash } from "./hash.ts";
import { createFleet, isCar, modelFor, paintOf, saltOf } from "./kits.ts";

// The rides parked along the kerbs (the rules' parked spots), each its own colour, parked along its street. One taken is gone from its
// kerb; one stepped off stays where the rules say it was left (the last six), its driver's door beside where the hero stood. Breaking into
// anything with an engine throws a burst of glass.
export interface Parked {
  readonly root: Group;
  show(
    day: DayState,
    x: number,
    z: number,
    heading: number,
    seconds: number,
    // A ride left on the street not to draw here (it is shown with its door swinging shut).
    hidden?: string,
  ): void;
  // The colour of a parked ride, by its id, for the ride under the hero.
  paintOf(id: string): string;
  // Where a ride left on the street is drawn (metres) and which way it faces, by its id.
  leftAt(
    id: string,
  ):
    | { readonly turn: number; readonly x: number; readonly z: number }
    | undefined;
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
const shards = 48;

const pose = new Matrix4();
const place = new Vector3();
const spin = new Quaternion();
const up = new Vector3(0, 1, 0);
const scale = new Vector3(1, 1, 1);
// Where a parked ride is drawn (metres): anything with four wheels in the parking bays past the kerb, a scooter, bike or motorbike
// at the kerb's edge of the pavement, along its street (a north-south street when it stands east or west of the borough's middle).
export const drawnAt = (
  spot: Readonly<{ ride: Wheels; x: number; z: number }>,
): { readonly turn: number; readonly x: number; readonly z: number } => {
  const local = spot.x % block;
  const northSouth = Math.abs(local - block / 2) === 850;
  const inward = kerbside(spot.ride) ? 0.78 : spot.ride === "semi" ? 2.95 : 2.6;
  const side = northSouth
    ? Math.sign(local - block / 2)
    : Math.sign((spot.z % block) - block / 2);
  return {
    turn: northSouth ? 0 : Math.PI / 2,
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
  const glass = new InstancedMesh(
    new PlaneGeometry(0.12, 0.09),
    new MeshBasicMaterial({ color: "#dff4ff", side: DoubleSide }),
    shards,
  );
  glass.name = "glass-burst";
  glass.visible = false;
  root.add(glass);
  // Where each ride left on the street is drawn, by where it was left, worked out when it first appears: the hero stood at its door.
  const placed = new Map<string, { turn: number; x: number; z: number }>();
  const keyOf = (ride: Left): string =>
    `${ride.id}@${String(ride.x)},${String(ride.z)}`;
  let known = new Set<string>();
  let burst: { at: number; x: number; z: number } | null = null;
  return {
    leftAt(id) {
      for (const [key, at] of placed) if (key.startsWith(`${id}@`)) return at;
      return undefined;
    },
    paintOf: (id) => colours.get(id) ?? "#e0b341",
    root,
    show(day, x, z, heading, seconds, hidden = "") {
      const taken = new Set(day.done);
      parked.forEach((spot, index) => {
        const at = drawnAt(spot);
        fleet.put(index, taken.has(spot.id) ? null : at);
        if (!known.has(spot.id) && taken.has(spot.id) && day.tick > 0)
          if (motors.includes(spot.ride))
            burst = { at: seconds, x: at.x, z: at.z };
      });
      known = taken;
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
      const flying = burst === null ? -1 : seconds - burst.at;
      glass.visible = burst !== null && flying >= 0 && flying < 1.4;
      if (burst === null || !glass.visible) return;
      for (let piece = 0; piece < shards; piece += 1) {
        const angle = hash(piece, 4, 4) * Math.PI * 2;
        const speed = 1.5 + hash(piece, 5, 5) * 3;
        const rise = 1.2 + hash(piece, 6, 6) * 2.5 - 4.9 * flying;
        place.set(
          burst.x + Math.cos(angle) * speed * flying,
          Math.max(0.02, 1.2 + rise * flying),
          burst.z + Math.sin(angle) * speed * flying,
        );
        spin.setFromAxisAngle(up, angle + flying * 9);
        glass.setMatrixAt(piece, pose.compose(place, spin, scale.setScalar(1)));
      }
      glass.instanceMatrix.needsUpdate = true;
    },
  };
}
