import { Group, Matrix4, Mesh, Vector3 } from "three";

import { rooms } from "../rules/rooms.ts";
import { scanned } from "./ground/scan.ts";
import { hash } from "./hash.ts";
import { many, type KitName, type Placed } from "./kit/kit.ts";
import { ringOf, shopRoof, soft, styles } from "./lots.ts";
import { createShell, footprint, parapet } from "./shell.ts";

// The city as it is seen from the air, and from the top of a climb: every low building's roof laid in slabs inside its parapet, with the
// hut its stair comes out by, air units, water tanks, rooflights, solar panels, dishes and the beds somebody grows tomatoes in.
interface Roof {
  readonly box: readonly [x0: number, x1: number, z0: number, z1: number];
  readonly height: number;
  readonly roll: number;
  readonly seed: number;
}
const roofs = (): readonly Roof[] => [
  ...styles.flatMap((_, borough) =>
    [0, 1, 2, 3].flatMap((corner) =>
      ringOf(borough, corner).map(({ box, height, roll }, index) => ({
        box,
        height,
        roll,
        seed: borough * 400 + corner * 100 + index,
      })),
    ),
  ),
  ...rooms.map(({ door, room }, index) => ({
    box: [
      room.x0 / 100,
      room.x1 / 100,
      Math.min(room.z0, door.z0) / 100,
      Math.max(room.z1, door.z1) / 100,
    ] as const,
    height: shopRoof + 0.24,
    roll: hash(index, 8, 21),
    seed: 9_000 + index,
  })),
];
// What stands on them: how much room it takes across and along (metres), how far off it is still drawn, its paints, and its height and
// width where it is stretched to fit.
interface Gear {
  readonly fit: readonly [number, number];
  readonly paints?: readonly string[];
  readonly reach: number;
  readonly size?: readonly [number, number, number];
  readonly up?: number;
}
const gear = {
  dish: { fit: [1.4, 1.4], reach: 200 },
  hvac: { fit: [2, 1.6], reach: 220, size: [1.7, 1.1, 1.3] },
  roofgarden: { fit: [4.4, 1.6], reach: 110 },
  skylight: { fit: [2.1, 4.5], reach: 320 },
  solarpanel: { fit: [4.2, 2.6], reach: 260 },
  stairhead: {
    fit: [2.6, 3.8],
    paints: ["#d8cdb8", "#b7bcc0", "#c98f6c", "#e8e4da"],
    reach: 340,
  },
  watertank: { fit: [2.4, 2.4], reach: 320, size: [2, 2.6, 2], up: 1.4 },
} as const satisfies Readonly<Partial<Record<KitName, Gear>>>;
type GearName = keyof typeof gear;
// Roofs are kitted out one of these ways, as far as there is room.
const outfits: readonly (readonly GearName[])[] = [
  ["stairhead", "hvac", "hvac", "dish"],
  ["skylight", "watertank", "hvac"],
  ["stairhead", "roofgarden", "roofgarden", "dish"],
  ["solarpanel", "solarpanel", "hvac", "solarpanel"],
  ["stairhead", "skylight", "watertank"],
  ["roofgarden", "solarpanel", "stairhead", "hvac"],
];

export function buildRoofscape(): Group {
  const root = new Group();
  root.name = "roofscape";
  const deck = createShell();
  const placed = new Map<GearName, Placed[]>();
  for (const { box, height, roll, seed } of roofs()) {
    const [x0, x1, z0, z1] = box;
    const edge = parapet;
    deck.flat(
      footprint(x0 + edge, x1 - edge, z0 + edge, z1 - edge, soft - edge),
      height,
      0.72 + hash(seed, 2, 6) * 0.35,
    );
    // Set down in rows across the roof, turned a quarter where that is how they fit.
    const outfit = outfits[Math.floor(roll * 97) % outfits.length] ?? [];
    const [west, east] = [x0 + 0.9, x1 - 0.9];
    let [x, z, deep] = [west, z0 + 0.9, 0];
    outfit.forEach((name, index) => {
      const { fit, ...more }: Gear = gear[name];
      const turned = fit[0] > fit[1] !== x1 - x0 > z1 - z0;
      const [w, d] = turned ? [fit[1], fit[0]] : fit;
      if (x + w > east) [x, z, deep] = [west, z + deep + 0.5, 0];
      if (x + w > east || z + d > z1 - 0.9) return;
      const size = more.size ?? [1, 1, 1];
      const at = new Matrix4()
        .makeRotationY((turned ? Math.PI / 2 : 0) + (index % 2) * Math.PI)
        .scale(new Vector3(...size))
        .setPosition(x + w / 2, height + (more.up ?? 0), z + d / 2);
      const paint = more.paints?.[seed % more.paints.length] ?? "#ffffff";
      placed.set(name, [...(placed.get(name) ?? []), [at, paint]]);
      x += w + 0.7;
      deep = Math.max(deep, d);
    });
  }
  const slabs = scanned("concrete", { across: 3.2 });
  slabs.vertexColors = true;
  const decks = new Mesh(deck.geometry(), slabs);
  decks.name = "roof-decks";
  decks.receiveShadow = true;
  root.add(decks);
  for (const [name, places] of placed)
    root.add(many(name, places, false, gear[name].reach));
  return root;
}
