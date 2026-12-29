import { Group, Matrix4, Mesh, Vector3 } from "three";

import { skins as citySkins } from "./glass.ts";
import { venues } from "../rules/venues.ts";
import { hash } from "./hash.ts";
import { createLoft } from "./loft.ts";
import { many, type Placed } from "./kit/kit.ts";
import { styles } from "./lots.ts";
import {
  buildTower,
  clear,
  deckOf,
  towerOf,
  u,
  v,
  type Lofts,
} from "./tower-designs.ts";

// Nakasato's skyline: every tower set back in a lot is a piece of futuristic architecture (`tower-designs.ts`), with glass curtain walls,
// white shells and fins and a neon crown in the borough's colour; in The Exchange and Neon Row glass sky bridges arch between towers.
// Three draws for the whole skyline: glass, shell, neon.
const tints = ["#ffffff", "#d4ecff", "#d8fff2", "#ffe6c9", "#e9e0ff"] as const;

// Glass bridges arching between the towers of two lots, over the street or right across the crossroads, at about half the lower one's
// height.
export function bridges(borough: number, into: Lofts, roll: number): number {
  let built = 0;
  for (const [a, b] of [
    [0, 1],
    [2, 3],
    [0, 2],
    [1, 3],
    [0, 3],
  ] as const) {
    const one = towerOf(borough, a);
    const other = towerOf(borough, b);
    if (one === null || other === null) continue;
    const y = Math.max(
      clear + 4,
      Math.min(one.height, other.height) * (0.45 + roll * 0.15),
    );
    const path = Array.from({ length: 17 }, (_, k) => {
      const t = k / 16;
      return new Vector3(
        one.x + (other.x - one.x) * t,
        y + Math.sin(Math.PI * t) * 3.5,
        one.z + (other.z - one.z) * t,
      );
    });
    into.glass.tube(path, 2.4, "#d4ecff", u, v);
    into.shell.tube(
      path.map((p) => p.clone().setY(p.y - 2.3)),
      0.5,
      "#eef1f4",
      1,
      1,
    );
    built += 1;
  }
  return built;
}

export interface Skyline {
  readonly root: Group;
  night(part: number): void;
}
export function buildSkyline(): Skyline {
  const root = new Group();
  root.name = "skyline";
  const skins = citySkins();
  const into = { glass: createLoft(), neon: createLoft(), shell: createLoft() };
  styles.forEach((look, borough) => {
    for (let corner = 0; corner < 4; corner += 1) {
      const tower = towerOf(borough, corner);
      const roll = hash(borough, corner, 7);
      if (tower !== null)
        buildTower(
          tower,
          into,
          tints[Math.floor(roll * tints.length)] ?? "#ffffff",
          look.trim ?? "#5beac6",
          roll,
        );
    }
    if (borough === 3 || borough === 4)
      bridges(borough, into, hash(borough, 2, 5));
  });
  // The record label's tower stands on its hall: discs of glass stacked up like records on a spindle.
  for (const { kind, middle } of venues)
    if (kind === "records")
      buildTower(
        {
          base: 8,
          design: "pods",
          height: 72,
          x: middle.x / 100,
          z: middle.z / 100,
        },
        into,
        "#e9e0ff",
        "#ff3df2",
        0.4,
      );
  for (const [name, loft, skin] of [
    ["tower-glass", into.glass, skins.glass],
    ["tower-shell", into.shell, skins.shell],
    ["tower-neon", into.neon, skins.neon],
  ] as const) {
    const mesh = new Mesh(loft.geometry(), skin);
    mesh.name = name;
    root.add(mesh);
  }
  // A landing deck, with its plant and mast, on every flat top.
  root.add(
    many(
      "helideck",
      styles.flatMap((_, borough) =>
        [0, 1, 2, 3].flatMap((corner): Placed[] => {
          const tower = towerOf(borough, corner);
          if (tower === null || tower.design === "blade") return [];
          const wide = deckOf(tower);
          return [
            [
              new Matrix4()
                .makeScale(wide, wide, wide)
                .setPosition(tower.x, tower.height + 0.02, tower.z),
              "#ffffff",
            ],
          ];
        }),
      ),
      false,
      420,
    ),
  );
  return { night: skins.night, root };
}
