import {
  BoxGeometry,
  CylinderGeometry,
  type Group,
  Mesh,
  type MeshStandardMaterial,
  SphereGeometry,
} from "three";

import { counterLine, displays } from "../rules/ador.ts";
import { adorStores, type AdorStore } from "../rules/ador-stores.ts";
import { storeyHeight } from "./haus-floors.ts";
import { sectorPoint, sectorTurn } from "./mall-points.ts";
import { tint } from "./venue-kits.ts";

// Inside each of ADOR's stores (`rules/ador-stores.ts`), where the rules put them: a rug in the store's colour, two displays either side
// of the aisle, the counter across the back (with low cabinets out to the glass), and a tall shelf against the hall's wall, all of it
// stocked with what the store sells, drawn simply: bottles at GLOW & CO, racks of clothes at THREADS, jars of sweets, shoeboxes, laptops,
// phones, glowing bottles behind Omi Omy's bar, gems, books, woks, lamps, balls, toys, screens and records. The person behind each counter
// is `npcs.ts`'s.
type Stock =
  "bottle" | "book" | "box" | "ball" | "disc" | "gem" | "rack" | "screen";
const stocks: Readonly<Record<string, readonly [Stock, string]>> = {
  books: ["book", "#ff8f5a"],
  food: ["disc", "#ffd166"],
  games: ["screen", "#7cf3ff"],
  glow: ["bottle", "#ff8fd8"],
  home: ["ball", "#fff1b8"],
  music: ["disc", "#c18cff"],
  omi: ["bottle", "#5beac6"],
  phones: ["screen", "#9fd8ff"],
  sneakers: ["box", "#ff5a6e"],
  sparkle: ["gem", "#e8f6ff"],
  sport: ["ball", "#4ade80"],
  sweets: ["ball", "#ff9ecb"],
  tech: ["screen", "#7cf3ff"],
  threads: ["rack", "#c18cff"],
  toys: ["gem", "#ffd166"],
};
const metre = (centimetres: number): number => centimetres / 100;

export function furnishStores(
  root: Group,
  solid: (color: string, glow?: boolean) => MeshStandardMaterial,
): void {
  const shapes: Readonly<
    Record<Stock, () => BoxGeometry | CylinderGeometry | SphereGeometry>
  > = {
    ball: () => new SphereGeometry(0.13, 10, 8),
    book: () => new BoxGeometry(0.06, 0.3, 0.22),
    bottle: () => new CylinderGeometry(0.06, 0.08, 0.26, 8),
    box: () => new BoxGeometry(0.34, 0.14, 0.2),
    disc: () => new CylinderGeometry(0.16, 0.16, 0.03, 16),
    // Four sides and two halves: a diamond.
    gem: () => new SphereGeometry(0.11, 4, 2),
    rack: () => new BoxGeometry(0.42, 0.62, 0.08),
    screen: () => new BoxGeometry(0.36, 0.24, 0.03),
  };
  const add = (
    store: AdorStore,
    geometry: BoxGeometry | CylinderGeometry | SphereGeometry,
    material: MeshStandardMaterial,
    out: number,
    side: number,
    y: number,
    turn = sectorTurn(store.sector),
  ): void => {
    const mesh = new Mesh(geometry, material);
    const [x, z] = sectorPoint(store.sector, out, side);
    mesh.position.set(x, store.floor * storeyHeight + y, z);
    mesh.rotation.y = turn;
    root.add(mesh);
  };
  for (const store of adorStores) {
    const [kind, colour] = stocks[store.id] ?? ["box", "#ffffff"];
    const make = shapes[kind];
    const accent = tint(store.sector + store.floor * 3);
    const glows = kind !== "rack" && kind !== "book" && kind !== "box";
    const good = (index: number): MeshStandardMaterial =>
      solid(
        index % 3 === 0 ? colour : index % 3 === 1 ? accent : "#ffffff",
        glows,
      );
    // The rug, then the two displays either side of the aisle, stocked on top.
    add(store, new BoxGeometry(6.4, 0.02, 3.2), solid(accent), 12.1, 0, 0.012);
    const [near, far] = [metre(displays.from), metre(displays.to)];
    const [inner, outer] = [metre(displays.inner), metre(displays.outer)];
    for (const sign of [-1, 1]) {
      const middle = (inner + outer) / 2;
      add(
        store,
        new BoxGeometry(outer - inner, 0.9, far - near),
        solid("#f4f1ea"),
        (near + far) / 2,
        sign * middle,
        0.45,
      );
      for (let k = 0; k < 6; k += 1)
        add(
          store,
          make(),
          good(k),
          near + 0.25 + (k % 2) * 0.6,
          sign * (inner + 0.3 + Math.floor(k / 2) * 0.7),
          kind === "rack" ? 1.25 : 1.02,
        );
    }
    // The counter across the back, its top lit in the store's colour, with low cabinets either side out to the glass.
    const line = metre(counterLine) + 0.4;
    add(store, new BoxGeometry(5, 1.05, 0.8), solid("#f4f1ea"), line, 0, 0.52);
    add(
      store,
      new BoxGeometry(5.02, 0.06, 0.82),
      solid(accent, true),
      line,
      0,
      1.07,
    );
    for (const sign of [-1, 1])
      add(
        store,
        new BoxGeometry(3.6, 1.1, 0.6),
        solid("#d9d2c4"),
        line,
        sign * 4.4,
        0.55,
      );
    // The shelf against the hall's wall: three rows stocked, the top one glowing.
    add(store, new BoxGeometry(10, 3.2, 0.5), solid("#2a2f45"), 16.8, 0, 1.6);
    for (let row = 0; row < 3; row += 1)
      for (let k = 0; k < 9; k += 1)
        add(store, make(), good(k + row), 16.45, -4 + k, 0.7 + row * 0.95);
    // Omi Omy's bar glows, and the clothes hang from a rail.
    if (store.id === "omi")
      add(
        store,
        new BoxGeometry(5.04, 0.1, 0.84),
        solid("#5beac6", true),
        line,
        0,
        0.12,
      );
    if (kind === "rack")
      for (const sign of [-1, 1])
        add(
          store,
          new BoxGeometry(2, 0.05, 0.05),
          solid("#c9d2e3"),
          (near + far) / 2,
          sign * ((inner + outer) / 2),
          1.6,
        );
  }
}
