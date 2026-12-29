import { Group } from "three";

import type { Spot } from "../rules/places.ts";
import { single, type KitName } from "./kit/kit.ts";
import { kitMaterial, type KitMaterial } from "./kit/material.ts";

// The things at the island's places, each modelled (`art/kit/kerbside.py`) and set at the kerb with its front to the street (`things.ts`
// sets them out): S's letters in mailboxes, scraps of paper, words scratched in a pillar of ice, a sack of loot, the courier desks'
// parcels, the drop boxes, the Faucet, the hideout's chest freezer, the dead lockers, the humming basement's door and the Rebrand booth.
// A thing may be made of several models, each at its own place in the thing's frame (metres), turned, painted and sized.
export type Piece = readonly [
  model: KitName,
  at?: readonly [x: number, y: number, z: number],
  turn?: number,
  size?: number,
  paint?: string,
];
export const pieces: Readonly<Partial<Record<Spot["kind"], readonly Piece[]>>> =
  {
    drop: [["dropbox"]],
    faucet: [["faucet"]],
    freezer: [["chestfreezer"]],
    gig: [["parcels"]],
    heroword: [["icepillar"]],
    letter: [["postbox"]],
    locker: [["lockers"]],
    loot: [["lootsack"]],
    plug: [["cellardoor"]],
    rebrand: [["rebrandbooth"]],
    word: [["note"]],
  };
// Things that are not their kind's usual shape, by the place they stand: a market stall under its awning, MAXX's side door with a sack
// left by it, Ms. Opal's yacht at the quay, the building site's crane (the magnet hangs from its jib) behind a hoarding, the gas station's
// vacuum on its stand, and the street words on a bench, a lamp post's flyer and a takeout menu board.
export const piecesById: Readonly<Record<string, readonly Piece[]>> = {
  "loot-stall": [
    ["stall", [0, 0, -0.4], 0, 0.72, "#ff5d9e"],
    ["lootsack", [0.75, 0, 0.75], 0.4, 0.8],
  ],
  "loot-vault": [["backdoor"], ["lootsack", [0.7, 0, 0.35], 1.2, 0.95]],
  "loot-yacht": [["yacht"]],
  "tool-magnet": [["sitecrane"]],
  "tool-vacuum": [["vacuumstand"]],
  "word-a": [["bench"], ["loosenote", [0.4, 0.465, 0.05], 0.3]],
  "word-b": [["lampflyer"]],
  "word-c": [["aboard"]],
};

// One material for each colour of paint, and one glass, shared by all of them.
const paints = new Map<string, KitMaterial>();
const painted = (colour: string): KitMaterial => {
  const made = paints.get(colour) ?? kitMaterial();
  made.color.set(colour);
  paints.set(colour, made);
  return made;
};
export const build = (list: readonly Piece[]): Group => {
  const group = new Group();
  for (const [
    model,
    [x, y, z] = [0, 0, 0],
    turn = 0,
    size = 1,
    paint = "#ffffff",
  ] of list) {
    const one = single(model, painted(paint));
    one.position.set(x, y, z);
    one.rotation.y = turn;
    one.scale.setScalar(size);
    group.add(one);
  }
  return group;
};
