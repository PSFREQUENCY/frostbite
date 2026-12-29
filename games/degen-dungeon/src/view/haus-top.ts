import {
  Color,
  CylinderGeometry,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
} from "three";

import { haus, hoverPad, penthouseFloor, topFloor } from "../rules/haus.ts";
import { whole, type KitName } from "./kit/kit.ts";
import type { KitMaterial } from "./kit/material.ts";

// The top of Haus De Savage (`haus-floors.ts` builds the floors below with the same tools): the penthouse on the twentieth floor, walled
// in glass, with a bed, a sofa and the hover car's pad held out west with a ring of light; and the roof, a crown of deck with its rail and
// edge, the pool, the Canopy's glass pavilion with its tables, the helicopter's pad and, over it all, a canopy of great leaves with light in
// their veins,
// which is handed back to sway.
// Stands a modelled thing somewhere in the tower (metres from its middle): how big, which way it is turned, and its paint.
export type Stand = (
  name: KitName,
  at: readonly [x: number, y: number, z: number],
  size?: number,
  turn?: number,
  paint?: string,
) => void;
export interface Kit {
  readonly kit: KitMaterial;
  readonly stand: Stand;
  disc(
    radius: number,
    y: number,
    x?: number,
    z?: number,
    material?: MeshStandardMaterial,
  ): Mesh;
  fence(radius: number, y: number, x?: number, z?: number): void;
  glass(color: string, opacity: number): MeshBasicMaterial;
  put<T extends Mesh>(mesh: T, x: number, y: number, z: number): T;
  ring(radius: number, y: number, color: string, x?: number, z?: number): void;
  readonly storey: number;
  toon(color: string): MeshStandardMaterial;
  readonly water: MeshBasicMaterial;
}

export function buildTop({
  disc,
  fence,
  glass,
  kit,
  put,
  ring,
  stand,
  storey,
  toon,
  water,
}: Kit): Group {
  const [px, pz] = [(hoverPad.x - haus.x) / 100, (hoverPad.z - haus.z) / 100];
  // The penthouse: walled in glass, a bed, a sofa, and the hover car's pad held out west with its ring of light.
  const top = penthouseFloor * storey;
  disc(13, top);
  put(
    new Mesh(
      new CylinderGeometry(12.6, 12.6, 3.6, 48, 1, true),
      glass("#ffe9c2", 0.2),
    ),
    0,
    top + 1.8,
    0,
  );
  ring(13, top + 0.02, "#ffd166");
  stand("bed", [4.8, top, -7.6], 1, -0.5, "#5d3fd3");
  stand("rug", [-3.4, top, -7.2], 1.5, 0.4, "#5a2478");
  stand("sofa", [-3.6, top, -8.6], 1, 0.4, "#5d3fd3");
  stand("coffeetable", [-3, top, -7], 1, 0.4);
  stand("telescope", [0.6, top, -11.2], 1, Math.PI);
  stand("floorlamp", [-5.8, top, -8.2]);
  stand("plant", [2.2, top, -10.4], 1.2);
  stand("plant", [7.8, top, -6.6], 1.2);
  disc(6, top, px, pz, toon("#2a2f45"));
  ring(4.6, top + 0.03, "#38e8ff", px, pz);
  // The roof: a crown of deck, its rail and edge, the pool, the Canopy and the helicopter's pad.
  const roof = topFloor * storey;
  disc(17, roof);
  fence(17, roof);
  ring(17, roof + 0.02, "#ff3df2");
  const pool = put(
    new Mesh(new CylinderGeometry(3.4, 3.4, 0.25, 32), water),
    10,
    roof + 0.05,
    -5,
  );
  pool.name = "haus-pool";
  ring(3.5, roof + 0.1, "#f4f8ff", 10, -5);
  put(
    new Mesh(
      new CylinderGeometry(3.6, 3.6, 3, 32, 1, true),
      glass("#ffe9c2", 0.25),
    ),
    -10,
    roof + 1.5,
    -5,
  );
  put(
    new Mesh(new CylinderGeometry(4, 4, 0.2, 32), toon("#2a2350")),
    -10,
    roof + 3.1,
    -5,
  );
  for (const [tx, tz] of [
    [-11.5, -4],
    [-8.6, -6.2],
    [-9.6, -3],
  ] as const)
    stand("cafetable", [tx, roof, tz], 1, tx);
  for (const [k, angle] of [0.4, 1.3, 2.2, 5.2].entries())
    stand(
      "patio",
      [10 + Math.sin(angle) * 5.4, roof, -5 + Math.cos(angle) * 5.4],
      0.8,
      angle,
      k % 2 === 0 ? "#ff8a3c" : "#38b6d8",
    );
  disc(4, roof + 0.05, 0, 14, toon("#3a3f47"));
  ring(3.2, roof + 0.12, "#ffd166", 0, 14);
  // The canopy's leaves, each a great glowing disc tilted out over the edge.
  const canopy = new Group();
  canopy.name = "haus-canopy";
  const blades = new InstancedMesh(whole("hausleaf"), kit, 12);
  blades.name = "haus-leaves";
  blades.castShadow = true;
  for (let leaf = 0; leaf < 12; leaf += 1) {
    const angle = (leaf * Math.PI * 2) / 12;
    blades.setMatrixAt(
      leaf,
      new Matrix4().compose(
        new Vector3(
          Math.sin(angle) * 14.5,
          roof + 5 + (leaf % 3) * 1.1,
          Math.cos(angle) * 14.5,
        ),
        new Quaternion().setFromEuler(new Euler(0.16, angle, 0, "YXZ")),
        new Vector3(1.15, 1.15, 1.15),
      ),
    );
    blades.setColorAt(leaf, new Color(leaf % 2 === 0 ? "#4fb84a" : "#a9c23a"));
  }
  canopy.add(blades);
  return canopy;
}
