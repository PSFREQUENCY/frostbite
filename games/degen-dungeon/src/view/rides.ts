import { Group } from "three";

import type { Ride } from "../rules/types.ts";
import { kitMaterial } from "./kit/material.ts";
import { single, type KitName } from "./kit/kit.ts";
import { modelFor } from "./kits.ts";
import { addNeon, type Neon } from "./neon.ts";
import { buildSaucer } from "./saucers.ts";

// The ride under the hero (`kits.ts` says which model): only one shows at a time. A ride taken from the kerb keeps its own colour; its
// windows are clear, and the driver's door swings open and shut as the hero gets in; its wheels turn as far as it has
// gone; the helicopter's rotor turns, and the visitors' saucer
// spins under the hero's feet; the Fancy Lot's hover car glows.
export interface Rides {
  readonly root: Group;
  show(
    ride: Ride,
    x: number,
    y: number,
    z: number,
    turn: number,
    seconds: number,
    paint?: string,
    // How far the driver's door is open (0 shut, 1 wide).
    door?: number,
    // Which one it is, by its id, for a car is one of eight (`kits.ts`).
    id?: string,
  ): void;
}

const standard: Readonly<Record<string, string>> = {
  bike: "#ff5d5d",
  board: "#ff7a1a",
  car: "#e0b341",
  hover: "#e6e9f2",
  moto: "#11131c",
  scooter: "#5beac6",
  semi: "#2f6fb5",
  truck: "#3fae6b",
  van: "#f4f8ff",
};
// Where each door has its hinge: the door's front edge, on the left (metres).
const hinges: Readonly<Partial<Record<KitName, readonly [number, number]>>> = {
  coupe: [0.98, 0.7],
  hover: [1.03, 0.7],
  hatch: [0.87, 0.88],
  saloon: [0.97, 1],
  sedan: [0.92, 0.98],
  semi: [1.27, 0.77],
  suv: [0.99, 0.95],
  taxi: [0.92, 0.98],
  truck: [1.02, 1.3],
  van: [1, 1.18],
};
const rotorAt = -0.25;

// One ride made ready: what hangs on a hinge or an axle on a pivot of its own.
interface Ready {
  readonly group: Group;
  readonly hinge: Group | null;
  readonly rotor: Group | null;
}

export function buildRides(): Rides {
  const root = new Group();
  root.name = "rides";
  const built = new Map<string, Ready>();
  const paint = kitMaterial();
  // Its windows are clear, to see who is inside.
  const clear = kitMaterial({ glass: true, tint: 0.14 });
  let spinner: Group | null = null;
  let glow: Neon | null = null;
  const make = (ride: Exclude<Ride, "foot">, model: KitName): Ready => {
    // The visitors' saucer, small enough to stand on, turning under the hero's feet.
    const group = ride === "saucer" ? new Group() : single(model, paint, clear);
    if (ride === "saucer") {
      spinner = buildSaucer();
      spinner.scale.setScalar(0.42);
      spinner.position.y = 0.32;
      group.add(spinner);
    }
    const pivot = (part: string, x: number, z: number): Group | null => {
      const meshes = [part, `${part}glass`].flatMap(
        (name) => group.getObjectByName(name) ?? [],
      );
      if (meshes.length === 0) return null;
      const on = new Group();
      on.name = `${part}-pivot`;
      on.position.set(x, 0, z);
      for (const mesh of meshes) mesh.position.set(-x, 0, -z);
      on.add(...meshes);
      group.add(on);
      return on;
    };
    const at = hinges[model];
    // The hover car floats (`lift.ts`) over a pool of its own light, lit along its body.
    if (ride === "hover") {
      glow = addNeon(group, {
        at: [0, 0.8, 0],
        colour: "#ff3df2",
        halo: 4,
        pool: [4, 6.4],
      });
      const pool = glow.root.getObjectByName("neon-pool");
      if (pool !== undefined) pool.position.y = -0.4;
    }
    root.add(group);
    return {
      group,
      hinge: at === undefined ? null : pivot("door", at[0], at[1]),
      rotor: pivot("rotor", 0, rotorAt),
    };
  };
  const last = { x: 0, z: 0 };
  return {
    root,
    show(ride, x, y, z, turn, seconds, colour, door = 0, id) {
      for (const { group } of built.values()) group.visible = false;
      if (ride === "foot") return;
      const model = modelFor(ride, id);
      const key = ride === "saucer" ? ride : model;
      const ready = built.get(key) ?? make(ride, model);
      built.set(key, ready);
      const { group, hinge, rotor } = ready;
      group.name = ride;
      group.visible = true;
      group.position.set(x, y, z);
      group.rotation.y = turn;
      if (hinge !== null) hinge.rotation.y = -door * 1.15;
      // The wheels turn as far as it has gone the way it faces; a jump from one place to another turns nothing.
      const gone =
        (x - last.x) * Math.sin(turn) + (z - last.z) * Math.cos(turn);
      if (Math.abs(gone) < 3) paint.userData.roll.value += gone;
      Object.assign(last, { x, z });
      paint.color.set(colour ?? standard[ride] ?? "#e0b341");
      if (rotor !== null) rotor.rotation.y = seconds * 18;
      if (spinner !== null) spinner.rotation.y = seconds * 2.4;
      if (ride === "hover") glow?.show(seconds);
    },
  };
}
