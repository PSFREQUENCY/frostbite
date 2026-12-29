import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";

import type { Ride } from "../rules/types.ts";
import { hash } from "./hash.ts";
import { hillAt } from "./hill.ts";
import { sharedKit, whole, type KitName } from "./kit/kit.ts";

// Which modelled ride (`kit/`) stands for each of the rules' rides. A car is one of eight, from a plain hatchback and a taxi to a saloon
// with a chrome grille and a low sports car, picked by its own id, so a car taken from the kerb is the same car under the hero and where
// it is left; and each is painted as such cars are.
export type Car =
  "coupe" | "hatch" | "saloon" | "sedan" | "suv" | "taxi" | "truck" | "van";
const street: readonly Car[] = [
  "sedan",
  "hatch",
  "suv",
  "taxi",
  "saloon",
  "hatch",
  "sedan",
  "coupe",
  "suv",
  "van",
  "truck",
  "taxi",
];
const parkable: readonly Car[] = [
  "sedan",
  "coupe",
  "hatch",
  "saloon",
  "suv",
  "hatch",
  "sedan",
  "taxi",
];
const paints: Readonly<Record<Car, readonly string[]>> = {
  coupe: ["#c8102e", "#f05a00", "#f2c200", "#0b5bd3", "#0f8f5a", "#e8eaed"],
  hatch: ["#b7312c", "#3f78b5", "#dfe3e6", "#6d8f5e", "#d98a2b", "#7b848f"],
  saloon: ["#0c0d10", "#3a0d16", "#101c33", "#8d939b", "#20312a"],
  sedan: ["#8e959d", "#23405f", "#e4e6e8", "#1b1d21", "#6b1f24", "#4d5b52"],
  suv: ["#e9ebed", "#15171a", "#4a5a4c", "#5c6570", "#7a2a22"],
  taxi: ["#f2b21a"],
  truck: ["#24504a", "#8d2a22", "#d9dcdf", "#2c4a78", "#15171a"],
  van: ["#dfe3e6", "#7d8896", "#2e4d6e", "#5a2430"],
};
const pick = <T>(list: readonly T[], roll: number, or: T): T =>
  list[Math.floor(roll * list.length)] ?? or;
// A number of its own for an id, the same every time.
export const saltOf = (id: string): number =>
  [...id].reduce(
    (sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 99_991,
    7,
  );

export const carInTraffic = (salt: number): Car =>
  pick(street, hash(salt, 9, 2), "sedan");
export const paintOf = (kind: Car, salt: number): string =>
  pick(paints[kind], hash(salt, 4, 8), "#8e959d");
export function modelFor(ride: Exclude<Ride, "foot">, id = ""): KitName {
  if (ride === "saucer") return "hover";
  if (ride !== "car") return ride;
  // The one on show, and a car of nobody's in particular, is the sports car.
  return id === "" || id.startsWith("ride-")
    ? "coupe"
    : pick(parkable, hash(saltOf(id), 3, 5), "sedan");
}
const cars: readonly string[] = Object.keys(paints);
export const isCar = (name: string): name is Car => cars.includes(name);

// Many rides at once, each its own model and paint: whatever is near is drawn whole, and what is far as a plainer copy of itself.
export interface Fleet {
  readonly root: Group;
  // Where one is now (metres), or null to take it off the street.
  put(
    index: number,
    at: {
      readonly turn: number;
      readonly x: number;
      readonly z: number;
    } | null,
  ): void;
  paint(index: number, colour: string, model?: KitName): void;
  // Draws them all as they stand, seen from a place.
  settle(x: number, z: number): void;
}
const near = 34;
const nearest = 7;
const up = new Vector3(0, 1, 0);

export function createFleet(
  name: string,
  models: readonly KitName[],
  room: number,
): Fleet {
  const root = new Group();
  root.name = name;
  const slots = Array.from({ length: room }, () => ({
    at: null as Parameters<Fleet["put"]>[1],
    colour: new Color("#8e959d"),
    model: models[0] ?? "sedan",
  }));
  const add = (model: KitName, most: number): InstancedMesh => {
    const mesh = new InstancedMesh(whole(model), sharedKit().solid, most);
    mesh.name = `${name}-${model}`;
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.setColorAt(0, new Color("#ffffff"));
    root.add(mesh);
    return mesh;
  };
  const meshes = new Map(
    [...new Set(models)].map((model) => [
      model,
      {
        far: isCar(model) ? add(`${model}-far`, room) : null,
        whole: add(model, isCar(model) ? nearest : room),
      },
    ]),
  );
  const pose = new Matrix4();
  const spot = new Vector3();
  const spin = new Quaternion();
  const size = new Vector3(1, 1, 1);
  return {
    paint(index, colour, model) {
      const slot = slots[index];
      if (slot === undefined) return;
      slot.colour.set(colour);
      if (model !== undefined) slot.model = model;
    },
    put(index, at) {
      const slot = slots[index];
      if (slot !== undefined) slot.at = at;
    },
    root,
    settle(x, z) {
      const used = new Map<InstancedMesh, number>();
      const shown = slots
        .flatMap((slot) =>
          slot.at === null
            ? []
            : [
                {
                  at: slot.at,
                  gap: Math.hypot(slot.at.x - x, slot.at.z - z),
                  slot,
                },
              ],
        )
        .sort((one, other) => one.gap - other.gap);
      for (const { at, gap, slot } of shown) {
        const pair = meshes.get(slot.model);
        if (pair === undefined) continue;
        const plain =
          pair.far !== null &&
          (gap > near || (used.get(pair.whole) ?? 0) >= nearest);
        const mesh = plain && pair.far !== null ? pair.far : pair.whole;
        const index = used.get(mesh) ?? 0;
        mesh.setMatrixAt(
          index,
          pose.compose(
            spot.set(at.x, hillAt(at.x, at.z), at.z),
            spin.setFromAxisAngle(up, at.turn),
            size,
          ),
        );
        mesh.setColorAt(index, slot.colour);
        used.set(mesh, index + 1);
      }
      for (const { far, whole: full } of meshes.values())
        for (const mesh of [far, full]) {
          if (mesh === null) continue;
          mesh.count = used.get(mesh) ?? 0;
          mesh.visible = mesh.count > 0;
          mesh.instanceMatrix.needsUpdate = true;
          if (mesh.instanceColor !== null)
            mesh.instanceColor.needsUpdate = true;
        }
    },
  };
}
