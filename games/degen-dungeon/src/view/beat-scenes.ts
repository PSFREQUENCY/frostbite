import { Group, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";

import { beatOf } from "../rules/story.ts";
import type { DayState, Point } from "../rules/types.ts";
import { dreams } from "../script/dreams.ts";
import { stories } from "../script/stories.ts";
import { buildLooked, type Actor } from "./actor.ts";
import { painted } from "./signs/neon-board.ts";
import { hash } from "./hash.ts";
import { hillAt } from "./hill.ts";
import { clerkLooks, thiefLook } from "./looks.ts";
import { addNeon, type Neon } from "./neon.ts";
import { build, type Piece } from "./pieces.ts";
import { softBox } from "./kit/matte.ts";

// Where the story's next beat is done, someone is waiting, with the things the beat is about: an auction's easels with gilt frames
// under an AUCTION sign for the shiny frame, a terminal for the Exchange, an arcade cabinet, a spool of wire and a fuse box, a miner's
// lamp by a carved rock, a safe, a couch to carry, a club's door and rope, a snow pile and a shovel, a notice board, a stoop with
// cards, a camera on its tripod, crates and buckets, a rowboat and a rod, a park bench, a pawn window. Which one is read from the beat's
// own words (`sceneOf`); a beat with nothing to hold has the person alone. A gold "!" turns over their head. Talk to them to do it.
export interface BeatScenes {
  readonly root: Group;
  show(state: DayState | null, hero: Point, seconds: number, dt: number): void;
}

export type Scene =
  | "arcade"
  | "auction"
  | "bench"
  | "boat"
  | "camera"
  | "club"
  | "couch"
  | "crates"
  | "lamp"
  | "notice"
  | "pawn"
  | "person"
  | "screen"
  | "snow"
  | "stoop"
  | "vault"
  | "wire";
const words: readonly (readonly [RegExp, Scene])[] = [
  [/frame|auction/iu, "auction"],
  [/arcade|cabinet|tournament/iu, "arcade"],
  [/wire|power|grid|splice|brownout|line under/iu, "wire"],
  [/carved|tunnel|lamp|mining/iu, "lamp"],
  [/vault|freezer|ledger|MAXX/iu, "vault"],
  [/couch|moving/iu, "couch"],
  [/club|door|party/iu, "club"],
  [/snow/iu, "snow"],
  [/notice|sign|form|fee/iu, "notice"],
  [/stoop|basement|alley|odds/iu, "stoop"],
  [/camera|selfie|face/iu, "camera"],
  [/screen|chart|token|trade|desk|Exchange/iu, "screen"],
  [/deliver|dispatch|courier|robot|bucket|Swap Meet/iu, "crates"],
  [/yacht|boat|pier|dock|fish|coat/iu, "boat"],
  [/park|listen/iu, "bench"],
  [/pawn|suit/iu, "pawn"],
];
export const sceneOf = (line: string): Scene =>
  words.find(([pattern]) => pattern.test(line))?.[1] ?? "person";

const gilt = "#e0b341";
export const scenes: Readonly<
  Record<Exclude<Scene, "person">, readonly Piece[]>
> = {
  arcade: [["cabinet", [0, 0, 0], 0, 1, "#3a2f7a"]],
  auction: [
    ["auctionframe", [-0.6, 0, -0.1], 0.12, 0.92],
    ["auctionframe", [0.6, 0, 0], -0.12],
    ["easel", [-1.75, 0, -0.3], 0.4, 0.8],
  ],
  bench: [["bench"]],
  boat: [["rowboat", [0, 0, 0], 1.2]],
  camera: [
    ["tripod", [-0.2, 0, 0.1], -0.3],
    ["ringlight", [0.75, 0, -0.3], -0.2, 0.7],
  ],
  club: [
    ["backdoor", [0, 0, -0.5]],
    ["ropeposts", [0, 0, 0.35], 0, 0.9],
  ],
  couch: [["sofa", [0, 0, 0], 0, 0.85, "#6a5acd"]],
  crates: [
    ["parcels", [-0.9, 0, 0]],
    ["bins", [0.2, 0, -0.9], 0, 0.7],
  ],
  lamp: [
    ["crystals-a", [-0.25, 0.1, -0.35]],
    ["lantern", [0.8, 0.46, 0.15], 0.3],
  ],
  notice: [["noticeboard"]],
  pawn: [["showcase"], ["safe", [-0.2, 0, -0.95], 0.2]],
  screen: [["atm"], ["auctionframe", [0.95, 0, -0.15], -0.25, 0.85]],
  snow: [["snowpile"]],
  stoop: [["stoop"]],
  vault: [["safe"]],
  wire: [["fusebox"]],
};

export function buildBeatScenes(): BeatScenes {
  const root = new Group();
  root.name = "beat-scenes";
  const props = new Map<Scene, Group>();
  const people = new Map<number, Actor>();
  const sign = new Mesh(
    new PlaneGeometry(1.6, 0.55),
    painted("AUCTION", gilt, 2.9),
  );
  sign.name = "auction-sign";
  // The "!" over the one waiting: a bar and a dot, glowing gold.
  const bang = new Group();
  bang.name = "beat-bang";
  const goldLit = new MeshBasicMaterial({ color: "#ffd166" });
  const bar = new Mesh(softBox(0.1, 0.32, 0.1), goldLit);
  bar.position.y = 0.12;
  const dot = new Mesh(softBox(0.1, 0.1, 0.1), goldLit);
  dot.position.y = -0.14;
  bang.add(bar, dot);
  root.add(bang);
  // Each beat's scene faces the hero the moment it is first shown, and stays put.
  let key = "";
  let facing = 0;
  let shiny: Neon | null = null;
  return {
    root,
    show(state, hero, seconds, dt) {
      const beat = state === null ? null : beatOf(state);
      for (const group of props.values()) group.visible = false;
      for (const actor of people.values()) actor.root.visible = false;
      bang.visible = false;
      if (state === null || beat === null) return;
      const words =
        stories[state.hero]?.[state.day - 3]?.[state.beat]?.line ??
        dreams[state.hero]?.line;
      const scene = sceneOf(words ?? "");
      const [x, z] = [beat.at.x / 100, beat.at.z / 100];
      const now = `${String(state.hero)}-${String(state.day)}-${String(state.beat)}`;
      if (now !== key) {
        key = now;
        facing = Math.atan2(hero.x - x, hero.z - z);
      }
      const ground = hillAt(x, z);
      if (scene !== "person") {
        let group = props.get(scene);
        if (group === undefined) {
          group = build(scenes[scene]);
          group.scale.setScalar(scene === "auction" ? 1.35 : 1.15);
          if (scene === "auction") {
            sign.position.set(0, 2.4, 0);
            group.add(sign);
            // The shiny frame up for auction glows gold, sparkles circling it.
            shiny = addNeon(group, {
              at: [0.6, 1.26, 0.1],
              colour: "#ffd166",
              halo: 1.9,
              ring: 0.75,
              sparkles: 8,
            });
          }
          props.set(scene, group);
          root.add(group);
        }
        group.visible = true;
        if (scene === "auction") shiny?.show(seconds);
        group.position.set(x, ground, z);
        group.rotation.y = facing;
      }
      // The one waiting stands a step to the side, turned to the hero, talking while the hero talks to them.
      const which = Math.floor(
        hash(state.hero, state.day, state.beat) * clerkLooks.length,
      );
      let actor = people.get(which);
      if (actor === undefined) {
        actor = buildLooked(
          clerkLooks[which] ?? thiefLook,
          `beat-person-${String(which)}`,
        );
        people.set(which, actor);
        root.add(actor.root);
      }
      const side = scene === "person" ? 0 : 1.4;
      const [px, pz] = [
        x + Math.cos(facing) * side,
        z - Math.sin(facing) * side,
      ];
      actor.root.visible = true;
      actor.root.position.set(px, hillAt(px, pz), pz);
      actor.root.rotation.y = Math.atan2(hero.x - px, hero.z - pz);
      actor.move(0, seconds, dt, state.talk !== null);
      bang.visible = state.talk === null;
      bang.position.set(
        px,
        hillAt(px, pz) + 2.35 + Math.sin(seconds * 3) * 0.08,
        pz,
      );
      bang.rotation.y = seconds * 2;
    },
  };
}
