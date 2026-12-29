import { Group, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from "three";

import { buildLot, styles } from "./lots.ts";
import { createShell } from "./shell.ts";
import { buildSkyline } from "./skyline.ts";
import { streetTrees } from "./pavement.ts";
import { facade, wallFinish } from "./facades.ts";
import { hallGlass, skins } from "./glass.ts";
import { hash } from "./hash.ts";
import { many, type Placed } from "./kit/kit.ts";
import { buildRoofscape } from "./roofscape.ts";
import { shopfronts } from "./signs/storefronts.ts";
import { matte } from "./kit/matte.ts";

// The buildings and trees of the nine boroughs, built from the rules' lots. Every lot is ringed by low buildings on the pavement, two to
// six floors, many with a little shop on the ground floor (an awning, a sign, a lit window at night); the towers stand back in the middle
// of the lot (`skyline.ts`), so the street feels like a street and the skyline is still there. Stucco and palms on the marina and the
// boardwalk, brick in Cold Harbor, Rug Row and Gig Street, sheds in The Shaft, and the Old Floe mostly park. The low walls are tiled with
// window bays: glass, curtains, some cracked, some boarded up.
export interface Blocks {
  // How dark it is (0 day, 1 night): windows and shop signs light up.
  night(part: number): void;
}

export function buildBlocks(city: Group): Blocks {
  const towers = new Group();
  towers.name = "towers";
  const lit: MeshStandardMaterial[] = [hallGlass()];
  const signs: MeshStandardMaterial[] = [];
  const fronts = createShell();
  const finish = wallFinish();
  styles.forEach((look, borough) => {
    const low = createShell();
    for (let corner = 0; corner < 4; corner += 1)
      if (borough !== 2 || corner === 3)
        buildLot(borough, corner, { fronts, low });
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
  });
  const shopMaterial = matte({
    color: "#ffffff",
    emissive: "#ffffff",
    emissiveIntensity: 0.1,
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
  towers.add(skyline.root, strip, buildRoofscape());
  city.add(
    towers,
    ...(["palm", "tree"] as const).map((kind) => {
      const trees = many(
        kind,
        streetTrees
          .filter((one) => one.kind === kind)
          .map(({ x, z }): Placed => {
            const size = 0.86 + hash(Math.round(x * 3), Math.round(z), 5) * 0.3;
            return [
              new Matrix4()
                .makeRotationY(hash(Math.round(x), Math.round(z * 3), 7) * 6.28)
                .scale(new Vector3().setScalar(size))
                .setPosition(x, 0, z),
              "#ffffff",
            ];
          }),
        false,
        260,
      );
      trees.name = `trees-${kind}`;
      return trees;
    }),
  );
  return {
    night(part) {
      skyline.night(part);
      for (const material of lit) material.emissiveIntensity = part * 1.1;
      for (const material of signs)
        material.emissiveIntensity = 0.1 + part * 0.9;
    },
  };
}
