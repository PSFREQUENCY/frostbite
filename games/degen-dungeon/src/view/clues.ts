import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
} from "three";

import { cluesOf, type Clue } from "../quest.ts";
import type { DayState } from "../rules/types.ts";
import { single, type KitName } from "./kit/kit.ts";

// What frost vision shows of the clues (`quest.ts` lists them, and the map marks them too): over each one a column of gold light seen
// through walls, a glowing ring on the floor, and the thing itself (`art/kit/kerbside.py`) turning in the air: a fan of glow sticks, a pizza in its open
// box, a horseshoe magnet and a canister vacuum with its hose.
export interface Clues {
  readonly root: Group;
  show(state: DayState | null, seconds: number): void;
}

const models: Readonly<Record<Clue["kind"], KitName>> = {
  glow: "glowsticks",
  magnet: "horseshoe",
  pizza: "pizzabox",
  vacuum: "canister",
};

// One clue's thing, as its own group: the magnet and the vacuum stand on their pallets like this too (`things.ts`).
export const clueShape = (kind: Clue["kind"]): Group => {
  const group = new Group();
  group.add(single(models[kind]));
  return group;
};

export function buildClues(): Clues {
  const root = new Group();
  root.name = "clues";
  const beam = new MeshBasicMaterial({
    blending: AdditiveBlending,
    color: "#ffe066",
    depthTest: false,
    depthWrite: false,
    opacity: 0.32,
    side: DoubleSide,
    transparent: true,
  });
  const kinds: readonly Clue["kind"][] = ["glow", "magnet", "pizza", "vacuum"];
  const marks = kinds.map((kind) => {
    const mark = new Group();
    mark.name = `clue-${kind}`;
    const pillar = new Mesh(
      new CylinderGeometry(0.7, 0.7, 60, 16, 1, true),
      beam,
    );
    pillar.position.y = 30;
    pillar.renderOrder = 5;
    const ring = new Mesh(new RingGeometry(0.9, 1.25, 32), beam);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    const thing = new Group();
    thing.name = "thing";
    // The thing itself, inside a soft golden glow.
    const halo = new Mesh(new SphereGeometry(0.75, 20, 14), beam);
    thing.add(halo, clueShape(kind));
    thing.scale.setScalar(2.4);
    mark.add(pillar, ring, thing);
    root.add(mark);
    return { kind, mark, thing };
  });
  return {
    root,
    show(state, seconds) {
      const shown: readonly Clue[] =
        state !== null && state.looking ? cluesOf(state) : [];
      beam.opacity = 0.26 + Math.sin(seconds * 4) * 0.08;
      for (const { kind, mark, thing } of marks) {
        const clue = shown.find((one) => one.kind === kind);
        mark.visible = clue !== undefined;
        if (clue === undefined) continue;
        mark.position.set(clue.x / 100, 0, clue.z / 100);
        thing.position.y = 2.2 + Math.sin(seconds * 2) * 0.15;
        thing.rotation.y = seconds * 1.5;
      }
    },
  };
}
