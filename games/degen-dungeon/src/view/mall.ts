import {
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
} from "three";

import {
  adorMiddle,
  doorHalf,
  escalators as lanes,
  laneBottom,
  laneTop,
  storeFront,
} from "../rules/ador.ts";
import { adorStores } from "../rules/ador-stores.ts";
import { painted } from "./signs/neon-board.ts";
import { storeyHeight } from "./haus-floors.ts";
import { buildAtrium } from "./mall-atrium.ts";
import { sectorPoint, sectorTurn } from "./mall-points.ts";
import { furnishStores } from "./mall-stores.ts";
import { settle } from "./settle.ts";
import { tint } from "./venue-kits.ts";
import { softBox } from "./kit/matte.ts";

// ADOR as a real mall (`rules/ador.ts` has its numbers): two floors of stores round an open atrium, each behind a glass front with a
// doorway in its middle and its name lit over it, frosted glass between neighbours, and inside each the displays, the counter and the
// shelves of `mall-stores.ts`. The gallery's floor is the ground floor's ceiling, open over the atrium behind a glass rail; the two
// escalators climb to it from the atrium's floor, their steps running. The guide desk glows in the middle, banners hang down the atrium
// and a ring of lights runs under the roof. The shoppers are `insiders.ts`'s. All the names are made up.
export interface Mall {
  // The escalators' steps running, by the clock.
  move(seconds: number): void;
  readonly root: Group;
}

// What the atrium's builder needs from the mall's: its materials and how to place a mesh.
export interface Kit {
  box(
    size: readonly [number, number, number],
    material: MeshStandardMaterial | MeshBasicMaterial,
  ): Mesh;
  readonly glass: MeshBasicMaterial;
  put(mesh: Mesh, x: number, y: number, z: number, turn?: number): Mesh;
  readonly root: Group;
  solid(color: string, glow?: boolean): MeshStandardMaterial;
}

export const gallery = storeyHeight;
// The escalators in metres from the hall's middle: foot and top.
export const escalators = lanes.map((lane) => ({
  bottom: [lane.x / 100, laneBottom / 100] as const,
  top: [lane.x / 100, laneTop / 100] as const,
  up: lane.up,
}));
const metre = (centimetres: number): number => centimetres / 100;
const [front, door] = [metre(storeFront), metre(doorHalf)];
const wallUnits = [1, 3, 5, 7, 9, 11, 13, 15].map(
  (heading) => (heading * Math.PI) / 8,
);

export function buildMall(): Mall {
  const root = new Group();
  root.name = "mall";
  root.position.set(metre(adorMiddle.x), 0, metre(adorMiddle.z));
  // One material for each colour, so `settle` can join the meshes that share it.
  const made = new Map<string, MeshStandardMaterial>();
  const solid = (color: string, glow = false): MeshStandardMaterial => {
    const key = `${color}${glow ? "!" : ""}`;
    const known = made.get(key);
    if (known !== undefined) return known;
    const material = new MeshStandardMaterial({
      color,
      emissive: glow ? color : "#000000",
      emissiveIntensity: glow ? 0.6 : 0,
      roughness: 0.55,
    });
    made.set(key, material);
    return material;
  };
  const glassOf = (opacity: number): MeshBasicMaterial =>
    new MeshBasicMaterial({
      color: "#cfefff",
      depthWrite: false,
      opacity,
      side: DoubleSide,
      transparent: true,
    });
  const [glass, frosted] = [glassOf(0.18), glassOf(0.42)];
  const put = (mesh: Mesh, x: number, y: number, z: number, turn = 0): Mesh => {
    mesh.position.set(x, y, z);
    mesh.rotation.y = turn;
    root.add(mesh);
    return mesh;
  };
  const box = (
    size: readonly [number, number, number],
    material: MeshStandardMaterial | MeshBasicMaterial,
  ): Mesh => new Mesh(softBox(...size), material);
  for (const floor of [0, 1]) {
    const base = floor * gallery;
    // Frosted glass between the stores, from their fronts to the hall's wall, with a steel post at the front.
    for (const angle of wallUnits) {
      const [sx, sz] = [Math.cos(angle), Math.sin(angle)];
      const [inner, outer] = [front / Math.cos(Math.PI / 8), 18.45];
      const middle = (inner + outer) / 2;
      put(
        box([0.08, gallery, outer - inner], frosted),
        sx * middle,
        base + gallery / 2,
        sz * middle,
        Math.atan2(sx, sz),
      );
      put(
        box([0.16, gallery, 0.16], solid("#c9d2e3")),
        sx * inner,
        base + gallery / 2,
        sz * inner,
      );
    }
    // Each store's front: glass either side of its doorway, a lit header and its name over the door, facing the atrium.
    for (const store of adorStores.filter((each) => each.floor === floor)) {
      const turn = sectorTurn(store.sector);
      const width = front * Math.tan(Math.PI / 8);
      for (const side of [-1, 1]) {
        const pane = (width - door) / 2;
        const [px, pz] = sectorPoint(store.sector, front, side * (door + pane));
        put(
          box([pane * 2, gallery, 0.06], glass),
          px,
          base + gallery / 2,
          pz,
          turn,
        );
        const [fx, fz] = sectorPoint(store.sector, front, side * door);
        put(
          box([0.12, gallery, 0.12], solid("#c9d2e3")),
          fx,
          base + gallery / 2,
          fz,
        );
      }
      const [hx, hz] = sectorPoint(store.sector, front - 0.05, 0);
      const colour = tint(store.sector + floor * 3);
      put(
        box([door * 2 + 0.6, 0.7, 0.22], solid(colour, true)),
        hx,
        base + 3.45,
        hz,
        turn,
      );
      const [nx, nz] = sectorPoint(store.sector, front - 0.2, 0);
      put(
        box([3.4, 0.6, 0.06], painted(store.label, colour, 5.6)),
        nx,
        base + 3.45,
        nz,
        turn + Math.PI,
      );
    }
  }
  const treads = buildAtrium(
    { box, glass, put, root, solid },
    gallery,
    escalators,
  );
  furnishStores(root, solid);
  settle(root);
  return {
    move: (seconds) => {
      for (const [tread, up] of treads)
        tread.offset.y = (up ? 1 : -1) * seconds * 1.25;
    },
    root,
  };
}
