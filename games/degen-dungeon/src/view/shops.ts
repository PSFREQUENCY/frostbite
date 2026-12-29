import {
  Color,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  PointLight,
  type Material,
  type Matrix4,
} from "three";

import { rooms, type Room } from "../rules/rooms.ts";
import { rayStore } from "../rules/sites.ts";
import { scanned, type Surface } from "./ground/scan.ts";
import { box } from "./hash.ts";
import { many, sharedKit, type KitName, type Placed } from "./kit/kit.ts";
import { matte, softBox } from "./kit/matte.ts";
import { depth, frameOf, front, standIn, turnOf } from "./shop-frame.ts";
import { flatsOver } from "./shop-flats.ts";
import { finishes, furniture } from "./shop-furniture.ts";
import { inkOf } from "./signs/inks.ts";
import { createLetters } from "./signs/letters.ts";

// The mom-and-pop shops you can walk into, one per room in the rules: a front with the shop's name over the door in lit channel letters, a
// neon sign out over the pavement, a striped awning, two display windows you can see in through, and glass doors that slide apart as you
// come near. Inside are a scanned floor, plastered walls with a skirting and a picture rail, lights, and what that kind of shop has
// (`shop-furniture.ts`). Two floors of flats sit on top. One lamp lights the shop the hero is nearest.
export interface Shops {
  readonly root: Group;
  // Opens the doors near the hero (metres) and lights the shop they are in or near.
  show(x: number, z: number, dt: number): void;
}

type Piece = readonly [Matrix4, string];
const middle = 5.6;
const blades: Readonly<Record<string, KitName>> = {
  arcade: "blade-arcade",
  bait: "blade-bait",
  barber: "blade-barber",
  bodega: "blade-bodega",
  coffee: "blade-coffee",
  gas: "blade-gas",
  gym: "blade-gym",
  hardware: "blade-hardware",
  laundry: "blade-laundry",
  noodles: "blade-noodles",
  pawn: "blade-pawn",
  pizza: "blade-pizza",
  restaurant: "blade-restaurant",
};

// What stands out on the street is seen from farther than what is inside.
const reachOf = (model: KitName): number =>
  model === "awning" || model.startsWith("blade-") ? 110 : 38;

function boxes(
  name: string,
  material: Material,
  pieces: readonly Piece[],
): InstancedMesh {
  const made = new InstancedMesh(
    softBox(1, 1, 1),
    material,
    Math.max(1, pieces.length),
  );
  made.name = name;
  made.castShadow = true;
  made.receiveShadow = true;
  pieces.forEach(([matrix, colour], index) => {
    made.setMatrixAt(index, matrix);
    made.setColorAt(index, new Color(colour));
  });
  return made;
}

export function buildShops(): Shops {
  const root = new Group();
  root.name = "shops";
  const walls: Piece[] = [];
  const trim: Piece[] = [];
  const glow: Piece[] = [];
  const glass: Matrix4[] = [];
  const floors = new Map<Surface, Piece[]>();
  const things = new Map<KitName, Placed[]>();
  const letters = createLetters();
  const doors: {
    readonly room: Room;
    readonly x: number;
    readonly z: number;
    open: number;
  }[] = [];
  const thing = (model: KitName, at: Matrix4, paint = "#ffffff"): void => {
    const list = things.get(model) ?? [];
    things.set(model, list);
    list.push([at, paint]);
  };
  for (const room of rooms) {
    const { toX, toZ } = frameOf(room);
    const [surface, floor, wall, face] = finishes[room.kind] ?? [
      "concrete",
      "#aaaaaa",
      "#dddddd",
      "#666666",
    ];
    const ink = inkOf(room.label);
    const put = (
      into: Piece[],
      u: number,
      w: number,
      y: number,
      width: number,
      height: number,
      deep: number,
      colour: string,
    ): void =>
      void into.push([box(toX(u), y, toZ(w), width, height, deep), colour]);
    const ground = floors.get(surface) ?? [];
    floors.set(surface, ground);
    const long = depth + 0.6;
    const thick = front - depth;
    const line = (depth + front) / 2;
    put(ground, middle, front / 2, -0.02, long, 0.07, front + 0.3, floor);
    put(trim, middle, front / 2, 3.65, long, 0.1, front + 0.3, "#e8e4da");
    put(walls, middle, -0.15, 1.8, long, 3.6, 0.3, wall);
    for (const side of [-0.15, depth + 0.15])
      put(walls, side, middle, 1.8, 0.3, 3.6, depth, wall);
    // A skirting and a rail round the room.
    for (const [y, tall] of [
      [0.08, 0.16],
      [3.42, 0.08],
    ] as const) {
      put(trim, middle, 0.02, y, depth, tall, 0.05, "#f0ece2");
      put(trim, 0.02, middle, y, 0.05, tall, depth, "#f0ece2");
      put(trim, depth - 0.02, middle, y, 0.05, tall, depth, "#f0ece2");
    }
    // The front: wall, two display windows in dark frames, and the doorway with its two sliding doors.
    for (const [from, to] of [
      [-0.3, 1],
      [4, 4.5],
      [6.7, 7.2],
      [10.2, depth + 0.3],
    ] as const)
      put(walls, (from + to) / 2, line, 1.8, to - from, 3.6, thick, face);
    for (const [from, to] of [
      [1, 4],
      [7.2, 10.2],
    ] as const) {
      const at = (from + to) / 2;
      const wide = to - from;
      put(walls, at, line, 0.35, wide, 0.7, thick, face);
      put(walls, at, line, 3.15, wide, 0.9, thick, face);
      put(trim, at, front + 0.03, 0.73, wide + 0.16, 0.08, 0.26, "#3a3f47");
      for (const y of [0.8, 2.68])
        put(trim, at, front - 0.12, y, wide, 0.07, 0.1, "#23262c");
      for (const u of [from + 0.035, at, to - 0.035])
        put(trim, u, front - 0.12, 1.74, 0.07, 1.9, 0.1, "#23262c");
      glass.push(box(toX(at), 1.74, toZ(front - 0.12), wide, 1.86, 0.02));
    }
    put(walls, middle, line, 3.1, 2.2, 1, thick, face);
    for (const u of [4.55, 6.65])
      put(trim, u, front - 0.05, 1.3, 0.1, 2.6, 0.14, "#23262c");
    // The signboard with the name in lit letters, lamps over it, and a neon sign out over the pavement.
    put(trim, middle, front + 0.09, 4.42, depth - 0.4, 1.02, 0.18, "#1b1e25");
    for (const y of [3.93, 4.91])
      put(glow, middle, front + 0.19, y, depth - 0.5, 0.025, 0.03, ink);
    const out = turnOf(room, "f");
    letters.add(
      room.label,
      [toX(middle), 4.42, toZ(front + 0.28)],
      out,
      0.6,
      depth - 1.6,
      ink,
    );
    const blade = blades[room.kind];
    if (blade !== undefined)
      thing(blade, standIn(room, 0.1, front + 0.78, "l", 3.05), ink);
    // Striped awnings over the windows.
    if (room.kind !== "loft" && room.kind !== "gas")
      for (const u of [1.5, 2.5, 3.5, 7.7, 8.7, 9.7])
        thing("awning", standIn(room, u, front + 0.02, "f", 2.85), face);
    // Lights in the ceiling.
    if (room.kind !== "loft")
      for (const u of [3, 8.2])
        put(glow, u, middle, 3.58, 0.16, 0.03, 6.4, "#fff3d6");
    for (const [model, u, w, facing, paint, y] of furniture[room.kind] ?? []) {
      // Cold Harbor Deli's freezer by the window keeps a case of frost for the freeze ray (`ray-view.ts`), so there is one bay fewer.
      if (room.id === rayStore && model === "freezer" && w > 9) continue;
      thing(model, standIn(room, u, w, facing, y), paint);
    }
    flatsOver(
      face,
      (part, ...rest) => put(part === "wall" ? walls : trim, ...rest),
      (u, w, y, ...size) => void glass.push(box(toX(u), y, toZ(w), ...size)),
    );
    doors.push({ open: 0, room, x: toX(middle), z: toZ(front - 0.1) });
  }
  const panes = sharedPane();
  const sliding = new InstancedMesh(
    softBox(1.1, 2.5, 0.05),
    panes,
    doors.length * 2,
  );
  sliding.name = "sliding-doors";
  root.add(
    boxes("shop-walls", scanned("plaster", { across: 3, deep: 0.8 }), walls),
    boxes("shop-trim", matte(), trim),
    boxes("shop-glow", new MeshBasicMaterial({ toneMapped: false }), glow),
    boxes(
      "shop-glass",
      panes,
      glass.map((matrix) => [matrix, "#ffffff"] as const),
    ),
    sliding,
    letters.build("shop-names"),
  );
  for (const [surface, pieces] of floors)
    root.add(
      boxes(
        `shop-floor-${surface}`,
        scanned(surface, { across: surface === "boards" ? 2 : 2.4 }),
        pieces,
      ),
    );
  for (const [model, places] of things)
    root.add(many(model, places, true, reachOf(model)));
  const lamp = new PointLight("#ffe2b0", 0, 16, 1.4);
  lamp.name = "shop-lamp";
  root.add(lamp);
  return {
    root,
    show(x, z, dt) {
      let nearest = -1;
      let gap = 22;
      doors.forEach((door, index) => {
        const away = Math.hypot(door.x - x, door.z - z);
        if (away < gap) {
          nearest = index;
          gap = away;
        }
        const want = away < 4.5 ? 1 : 0;
        door.open += (want - door.open) * Math.min(1, dt * 6);
        const slide = 0.55 + door.open * 1.05;
        for (const [side, way] of [-1, 1].entries())
          sliding.setMatrixAt(
            index * 2 + side,
            box(door.x + way * slide, 1.25, door.z, 1, 1, 1),
          );
      });
      sliding.instanceMatrix.needsUpdate = true;
      const lit = doors[nearest];
      lamp.intensity = lit === undefined ? 0 : 11;
      if (lit === undefined) return;
      const { toX, toZ } = frameOf(lit.room);
      lamp.position.set(toX(middle), 3.2, toZ(depth / 2));
    },
  };
}
// The shops' window glass is as clear as the modelled things' own.
function sharedPane(): MeshBasicMaterial | ReturnType<typeof matte> {
  const { envMap } = sharedKit().glass;
  return matte({
    color: "#cfe6ee",
    depthWrite: false,
    envMap,
    envMapIntensity: 1.2,
    metalness: 0.4,
    opacity: 0.22,
    roughness: 0.05,
    transparent: true,
  });
}
