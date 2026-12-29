import { Group, Matrix4, Vector3, type Object3D } from "three";

import { clinging } from "../rules/climb.ts";
import type { Flat, Home } from "../rules/flats.ts";
import { letterAt } from "../rules/mountain.ts";
import type { DayState } from "../rules/types.ts";
import { wallBeside } from "../rules/world.ts";
import { flatHeight, storeyAt } from "./flat-height.ts";
import { hash } from "./hash.ts";
import { hillAt } from "./hill.ts";
import { many, single, type KitName } from "./kit/kit.ts";
import { kitMaterial } from "./kit/material.ts";
import { roofAt } from "./lots.ts";

// The windows up a wall, and the flats behind them (`rules/flats.ts`), modelled (`art/kit/flats.py`). Up a wall there is a real window in
// front of the climber, a stone surround with a curtain and a light behind the glass; its sash slides up, and on the other side of it is
// the room: papered walls over a panelled dado, boards, a radiator, curtains, a front door at the back, and the furniture of whoever
// lives there. Through the open window is the town itself, from up here.
type Thing = readonly [
  name: KitName,
  x: number,
  y: number,
  z: number,
  turn: number,
  paint: string,
  size?: number,
];
const quarter = Math.PI / 2;
// Where everything stands, in metres in the flat's frame (x to the left of someone looking out, z back from the window).
const homes: Readonly<Record<Home, readonly Thing[]>> = {
  empty: [
    ["tolet", -2.38, 0, -4.5, 0.15, "#ffffff"],
    ["looseboard", 1.6, 0, -3.3, 0.2, "#ffffff"],
  ],
  loft: [
    ["easel", -1.8, 0, -2.6, 0.5, "#ffffff"],
    ["bookcase", 2.62, 0, -2.9, -quarter, "#ffffff", 0.76],
    ["coffeetable", -2.55, 0, -3.95, quarter, "#ffffff"],
    ["rug", 0.5, 0.004, -2.6, 0, "#2f5d62", 0.85],
    ["floorlamp", 2.55, 0, -0.5, 0, "#ffffff"],
    ["picture", -2.88, 1.6, -1.2, quarter, "#d98a2b"],
    ["picture", -2.88, 1.55, -2.7, quarter, "#3f78b5"],
    ["picture", 1.3, 1.6, -4.97, 0, "#b5445a"],
    ["plant", 2.45, 0, -4.5, 0.6, "#ffffff", 0.8],
  ],
  snack: [
    ["sofa", -2.3, 0, -2.8, quarter, "#b5553a"],
    ["kitchen", 1.55, 0, -4.67, 0, "#d9d2c0"],
    ["coffeetable", 2.05, 0, -1.85, 0, "#ffffff"],
    ["rug", 0.1, 0.004, -2.4, 0, "#8a4b3a", 0.75],
    ["plant", 2.45, 0, -0.55, 0.4, "#ffffff", 0.75],
    ["floorlamp", -2.5, 0, -0.75, 0, "#ffffff"],
    ["picture", -2.88, 1.62, -2.3, quarter, "#5b8a72"],
    ["picture", -2.88, 1.62, -3.4, quarter, "#c98a4b"],
  ],
};
const papers = ["#8fae9b", "#c9a27e", "#93a3bd", "#c7b777", "#b98d92"];
const sashLift = 0.72;

export interface Flats {
  readonly root: Group;
  // Draws the window or the room of a day, the sash as far up as it is (0 to 1).
  show(state: DayState | null, sash?: number): void;
}

// A window or a room built round its sash, clear glass and all.
const glazed = (name: KitName, colour: string) => {
  const paint = kitMaterial();
  paint.color.set(colour);
  const group = single(name, paint, kitMaterial({ glass: true, tint: 0.12 }));
  const sashes = ["sash", "sashglass"].flatMap(
    (part) => group.getObjectByName(part) ?? [],
  );
  // The sun comes in: a room's own walls and ceiling keep none of it off.
  group.traverse((part) => {
    part.castShadow = false;
  });
  return { group, paint, sashes };
};
const slide = (sashes: readonly Object3D[], up: number): void => {
  for (const sash of sashes) sash.position.y = sashLift * up;
};

export function buildFlats(): Flats {
  const root = new Group();
  root.name = "flats";
  let window: ReturnType<typeof glazed> | null = null;
  let room: ReturnType<typeof glazed> | null = null;
  const furniture = new Map<Home, Group>();
  const furnish = (home: Home): Group => {
    const known = furniture.get(home);
    if (known !== undefined) return known;
    const group = new Group();
    group.name = `flat-${home}`;
    for (const [name, x, y, z, turn, paint, size = 1] of homes[home]) {
      const at = new Matrix4()
        .makeRotationY(turn)
        .scale(new Vector3(size, size, size))
        .setPosition(x, y, z);
      group.add(many(name, [[at, paint]], true));
    }
    furniture.set(home, group);
    root.add(group);
    return group;
  };
  const stand = (
    group: Group,
    { east, south, x, z }: Pick<Flat, "east" | "south" | "x" | "z">,
    y: number,
  ): void => {
    group.visible = true;
    group.position.set(x / 100, y, z / 100);
    group.rotation.y = Math.atan2(-east, -south);
  };
  return {
    root,
    show(state, sash = 0) {
      if (window !== null) window.group.visible = false;
      if (room !== null) room.group.visible = false;
      for (const group of furniture.values()) group.visible = false;
      if (state === null) return;
      const { flat } = state;
      if (flat !== null) {
        room ??= glazed("flat", "#ffffff");
        root.add(room.group);
        room.paint.color.set(
          papers[
            Math.floor(hash(flat.x, flat.z, flat.level) * papers.length)
          ] ?? "#8fae9b",
        );
        const y = hillAt(flat.out.x / 100, flat.out.z / 100) + flatHeight(flat);
        slide(room.sashes, 1);
        stand(room.group, flat, y);
        stand(furnish(flat.home), flat, y);
        return;
      }
      if (!clinging(state) || letterAt(state.x, state.z) >= 0) return;
      const wall = wallBeside(state.x, state.z);
      if (wall === null) return;
      const { east, gap, south } = wall;
      const top = roofAt(
        (state.x + east * (gap + 150)) / 100,
        (state.z + south * (gap + 150)) / 100,
      );
      if (top === null) return;
      window ??= glazed("flatwindow", "#ffffff");
      root.add(window.group);
      slide(window.sashes, sash);
      stand(
        window.group,
        { east, south, x: state.x + east * gap, z: state.z + south * gap },
        hillAt(state.x / 100, state.z / 100) + storeyAt(state.level, top),
      );
    },
  };
}
