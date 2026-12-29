import { Group } from "three";

import {
  bigHill,
  bowl,
  parkMiddle,
  pipes,
  rails,
  rollers,
  table,
} from "../rules/skate-park.ts";
import type { Point } from "../rules/types.ts";
import { one, type KitName } from "./kit/kit.ts";

// Meme Market Skate Park as it is seen: the slab and everything on it, modelled in Blender (`art/kit/skate.py`) to the very shapes the
// rules roll a board over (`rules/skate-park.ts`), each where the rules have it.
const pipeKits: readonly KitName[] = ["skatemini", "skatepipe", "skatevert"];
export function buildSkateGround(): Group {
  const root = new Group();
  root.name = "skate-ground";
  const [mx, mz] = [parkMiddle.x / 100, parkMiddle.z / 100];
  const lay = (name: KitName, at: Point, turn = 0, y = 0): void => {
    const made = one(name);
    made.position.set(mx + at.x / 100, y, mz + at.z / 100);
    made.rotation.y = turn;
    root.add(made);
  };
  lay("skatefloor", { x: 0, z: 0 });
  lay("skatebowl", bowl);
  pipes.forEach((pipe, k) => {
    lay(pipeKits[k] ?? "skatepipe", pipe);
  });
  lay("skatehill", bigHill);
  lay("skatetable", table);
  lay("skaterollers", rollers);
  for (const rail of rails) lay("grindrail", rail, Math.PI / 2, 0.045);
  lay("boardrack", { x: 400, z: -2_010 });
  return root;
}
