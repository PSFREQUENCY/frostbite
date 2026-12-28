import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  MeshToonMaterial,
  type BufferGeometry,
  type Matrix4,
} from "three";

import { block } from "../rules/constants.ts";
import { buildLot, styles } from "./lots.ts";
import { createShell } from "./shell.ts";
import { buildSkyline } from "./skyline.ts";
import { buildTrees, type TreeSpot } from "./trees.ts";
import { facade, wallFinish } from "./facades.ts";
import { skins } from "./glass.ts";
import { shopfronts, toonSteps } from "./textures.ts";

// The buildings and trees of the nine boroughs, built from the rules' lots. Every lot is ringed by low buildings on the pavement, two to
// six floors, many with a little shop on the ground floor (an awning, a sign, a lit window at night); the towers stand back in the middle
// of the lot (`skyline.ts`), so the street feels like a street and the skyline is still there. Stucco and palms on the marina and the
// boardwalk, brick in Cold Harbor, Rug Row and Gig Street, sheds in The Shaft, and the Old Floe mostly park. The low walls are tiled with
// window bays: glass, curtains, some cracked, some boarded up.
const toon = (colour: string): MeshToonMaterial =>
  new MeshToonMaterial({ color: colour, gradientMap: toonSteps });

function instanced(
  name: string,
  geometry: BufferGeometry,
  pieces: readonly (readonly [Matrix4, string])[],
): InstancedMesh {
  const mesh = new InstancedMesh(
    geometry,
    toon("#ffffff"),
    Math.max(1, pieces.length),
  );
  mesh.name = name;
  mesh.count = pieces.length;
  pieces.forEach(([matrix, colour], index) => {
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, new Color(colour));
  });
  return mesh;
}

export interface Blocks {
  // How dark it is (0 day, 1 night): windows and shop signs light up.
  night(part: number): void;
}

export function buildBlocks(city: Group): Blocks {
  const towers = new Group();
  towers.name = "towers";
  const lit: MeshStandardMaterial[] = [];
  const signs: MeshToonMaterial[] = [];
  const roofs: [Matrix4, string][] = [];
  const tanks: [Matrix4, string][] = [];
  const trees: TreeSpot[] = [];
  const fronts = createShell();
  const finish = wallFinish();
  styles.forEach((look, borough) => {
    const low = createShell();
    for (let corner = 0; corner < 4; corner += 1)
      if (borough !== 2 || corner === 3)
        buildLot(borough, corner, { fronts, low, roofs, tanks });
    const [front] = look.walls;
    for (const [shell, wall, name] of [[low, front, "low"]] as const) {
      const material = new MeshStandardMaterial({
        color: "#ffffff",
        emissive: "#ffffff",
        emissiveIntensity: 0,
        envMap: skins().sky,
        envMapIntensity: 0.9,
        metalness: 1,
        roughness: 1,
        vertexColors: true,
      });
      if (finish === null) material.metalness = 0;
      const day = facade(
        borough * 2 + (name === "low" ? 0 : 1),
        wall,
        look.trim,
        false,
      );
      const night = facade(
        borough * 2 + (name === "low" ? 0 : 1),
        wall,
        look.trim,
        true,
      );
      if (day === null || night === null) material.color.set(wall);
      else {
        material.map = day;
        material.emissiveMap = night;
        material.roughnessMap = finish;
        material.metalnessMap = finish;
        lit.push(material);
      }
      const mesh = new Mesh(shell.geometry(), material);
      mesh.name = `${name}-${String(borough)}`;
      towers.add(mesh);
    }
    if (look.trees === null) return;
    const left = (block * (borough % 3)) / 100;
    const top = (block * Math.floor(borough / 3)) / 100;
    for (let k = 0; k < 14; k += 1) {
      const along = (k % 7) * 16 + 8;
      if (along > 46 && along < 74) continue;
      const side = k < 7 ? 51.2 : 68.8;
      const x = left + (k % 2 === 0 ? along : side);
      const z = top + (k % 2 === 0 ? side : along);
      trees.push({ kind: look.trees, x, z });
    }
  });
  const shopMaterial = new MeshToonMaterial({
    color: "#ffffff",
    emissive: "#ffffff",
    emissiveIntensity: 0.1,
    gradientMap: toonSteps,
  });
  const day = shopfronts(false);
  const night = shopfronts(true);
  if (day !== null && night !== null) {
    shopMaterial.map = day;
    shopMaterial.emissiveMap = night;
    signs.push(shopMaterial);
  } else shopMaterial.color.set("#3a3346");
  const strip = new Mesh(fronts.geometry(), shopMaterial);
  strip.name = "shopfronts";
  const skyline = buildSkyline();
  towers.add(
    skyline.root,
    strip,
    instanced("roof-units", new BoxGeometry(1, 1, 1), roofs),
    instanced("water-tanks", new CylinderGeometry(0.5, 0.5, 1, 8), tanks),
  );
  city.add(towers, ...buildTrees(trees));
  return {
    night(part) {
      skyline.night(part);
      for (const material of lit) material.emissiveIntensity = part * 1.1;
      for (const material of signs)
        material.emissiveIntensity = 0.1 + part * 0.9;
    },
  };
}
