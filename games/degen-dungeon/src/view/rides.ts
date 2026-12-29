import { Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry } from "three";

import type { Ride } from "../rules/types.ts";
import { kitMaterial } from "./kit/material.ts";
import { single, type KitName } from "./kit/kit.ts";
import { isCar, modelFor } from "./kits.ts";
import { addNeon, type Neon } from "./neon.ts";
import { buildSaucer } from "./saucers.ts";

// The ride under the hero (`kits.ts` says which model): only one shows at a time. A ride taken from the kerb keeps its own colour, a car its
// broken side window; the driver's door swings open and shut as the hero gets in; its wheels turn as far as it has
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
    broken?: boolean,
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
  hatch: [0.87, 0.88],
  saloon: [0.97, 1],
  sedan: [0.92, 0.98],
  semi: [1.27, 0.77],
  suv: [0.99, 1.04],
  taxi: [0.92, 0.98],
  truck: [1.02, 1.6],
  van: [1, 1.6],
};
const rotorAt = -0.25;

// A side window smashed: a star of bright cracks with a hole at its middle.
function smashed(): Mesh {
  const star = new Shape();
  for (let k = 0; k <= 22; k += 1) {
    const angle = (k / 22) * Math.PI * 2;
    const out = k % 2 === 0 ? 0.3 - (k % 5) * 0.03 : 0.06;
    star.lineTo(Math.cos(angle) * out, Math.sin(angle) * out * 0.6);
  }
  const mesh = new Mesh(
    new ShapeGeometry(star).rotateY(Math.PI / 2),
    new MeshBasicMaterial({
      color: "#e9f4fa",
      opacity: 0.75,
      transparent: true,
    }),
  );
  mesh.name = "broken-window";
  return mesh;
}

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
  const crack = smashed();
  let spinner: Group | null = null;
  let glow: Neon | null = null;
  const make = (ride: Exclude<Ride, "foot">, model: KitName): Ready => {
    // The visitors' saucer, small enough to stand on, turning under the hero's feet.
    const group = ride === "saucer" ? new Group() : single(model, paint);
    if (ride === "saucer") {
      spinner = buildSaucer();
      spinner.scale.setScalar(0.42);
      spinner.position.y = 0.32;
      group.add(spinner);
    }
    const pivot = (part: string, x: number, z: number): Group | null => {
      const mesh = group.getObjectByName(part);
      if (mesh === undefined) return null;
      const on = new Group();
      on.name = `${part}-pivot`;
      on.position.set(x, 0, z);
      mesh.position.set(-x, 0, -z);
      on.add(mesh);
      group.add(on);
      return on;
    };
    const at = hinges[model];
    // A car's roof comes off with a hero in it, for the horns, the hats and the view.
    const roof = group.getObjectByName("roof");
    if (roof !== undefined) roof.visible = !isCar(model) || model === "van";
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
    show(ride, x, y, z, turn, seconds, colour, broken = false, door = 0, id) {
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
      const doorway = group.getObjectByName("doorway");
      if (doorway !== undefined) doorway.visible = door > 0.01;
      // The wheels turn as far as it has gone the way it faces; a jump from one place to another turns nothing.
      const gone =
        (x - last.x) * Math.sin(turn) + (z - last.z) * Math.cos(turn);
      if (Math.abs(gone) < 3) paint.userData.roll.value += gone;
      Object.assign(last, { x, z });
      paint.color.set(colour ?? standard[ride] ?? "#e0b341");
      crack.visible = broken && hinges[model] !== undefined;
      if (crack.visible) {
        const [side, front] = hinges[model] ?? [0.9, 1];
        crack.position.set(
          side * 0.93,
          model === "coupe" ? 0.98 : 1.18,
          front - 0.75,
        );
        group.add(crack);
      }
      if (rotor !== null) rotor.rotation.y = seconds * 18;
      if (spinner !== null) spinner.rotation.y = seconds * 2.4;
      if (ride === "hover") glow?.show(seconds);
    },
  };
}
