import { Box3, CylinderGeometry, Group, Mesh, TorusGeometry } from "three";

import { statues } from "../rules/statues.ts";
import { skins } from "./glass.ts";
import { characters } from "./heroes/characters.ts";
import { Figure } from "./heroes/figure.ts";
import { maskFor, masks } from "./masks.ts";
import { matte } from "./kit/matte.ts";

// The nine statues on their plinths, one in each borough's middle street: athletes caught at full sprint, sculpted (`art/heroes/cast.py`),
// each in its own stone and its own mask. The Ice
// Runner in The Old Floe is the Time Machine: when the hero reaches the top it lifts off its plinth on a column of light and the ring
// opens on the street round it.
export interface Statue {
  // Eases the Ice Runner toward risen or asleep, and turns the ring.
  pose(risen: boolean, seconds: number, dt: number): void;
  readonly root: Group;
}

// Each statue's stone, by the rules' order.
export const stones: readonly string[] = [
  "#b07a3a",
  "#efeae2",
  "#bfe9ff",
  "#c9ced8",
  "#d9a63a",
  "#e8b8c8",
  "#c1653d",
  "#5d6470",
  "#d8b47a",
];
const scale = 1.35;
const plinthHeight = 1;
const ice = 2;

// A statue's own surface: bronze and gold are metal, the rest is polished stone.
const cast: readonly number[] = [0, 4];
export function carved(figure: Figure, index: number): void {
  const { material } = figure.skin;
  material.color.set(stones[index] ?? "#ffffff");
  material.envMap = skins().sky;
  material.envMapIntensity = 0.7;
  if (cast.includes(index)) {
    material.metalness = 0.85;
    material.roughness = 0.34;
  }
  // The mask goes on over the face, and the eyes behind it are not seen.
  const mask = maskFor(index, 0.087);
  mask.position.set(0, 0.11, -0.006);
  const head = figure.bone("head");
  for (const eye of [...head.children])
    if (eye instanceof Mesh) eye.visible = false;
  head.add(mask);
}

// A runner at full sprint, standing on the toes of the pushing foot at height 0: the right leg driving up in front, the arms swung hard.
export function athlete(index: number): Group {
  const { lid, look } = characters.runner;
  const figure = new Figure("runner", look, lid);
  carved(figure, index);
  figure.turn("root", 0.06);
  figure.turn("body", 0.26, 0.16);
  figure.turn("head", -0.28, -0.14);
  figure.turn("leg.R", -1.3);
  figure.turn("shin.R", 1.6);
  figure.turn("foot.R", -0.2);
  figure.turn("leg.L", 0.55);
  figure.turn("shin.L", 0.35);
  figure.turn("foot.L", 0.75);
  figure.turn("arm.R", 0.95, 0, -0.1);
  figure.turn("fore.R", -1.35);
  figure.turn("arm.L", -0.95, 0, 0.1);
  figure.turn("fore.L", -1.4);
  figure.root.updateMatrixWorld(true);
  const box = new Box3().setFromObject(figure.root, true);
  figure.root.position.y = -box.min.y;
  const root = new Group();
  root.add(figure.root);
  root.scale.setScalar(1.85 / characters.runner.tall);
  return root;
}

export function buildStatue(): Statue {
  const root = new Group();
  root.name = "statues";
  const base = new CylinderGeometry(1, 1.15, plinthHeight, 32);
  const rim = new TorusGeometry(1.02, 0.05, 8, 48);
  const stonework = matte({ color: "#6b6a68", roughness: 0.5 });
  let runner: Group | null = null;
  statues.forEach(({ x, z }, index) => {
    const place = new Group();
    place.name = `statue-${String(index)}`;
    place.position.set(x / 100, 0, z / 100);
    // Every statue faces along its street, toward the middle of the borough.
    place.rotation.y = x % 12_000 < 6_000 ? Math.PI / 2 : -Math.PI / 2;
    const plinth = new Mesh(base, stonework);
    plinth.position.y = plinthHeight / 2;
    const glow = new Mesh(
      rim,
      matte({
        color: masks[index]?.detail ?? "#ffffff",
        emissive: masks[index]?.detail ?? "#ffffff",
      }),
    );
    glow.rotation.x = Math.PI / 2;
    glow.position.y = plinthHeight;
    const figure = new Group();
    figure.name = index === ice ? "runner" : "figure";
    figure.position.y = plinthHeight;
    figure.scale.setScalar(scale);
    const body = athlete(index);
    figure.add(body);
    place.add(plinth, glow, figure);
    root.add(place);
    if (index === ice) runner = figure;
  });
  const ring = new Mesh(
    new TorusGeometry(2.2, 0.14, 8, 40),
    matte({
      color: "#5beac6",
      emissive: "#5beac6",
    }),
  );
  ring.name = "machine";
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.2;
  root.getObjectByName(`statue-${String(ice)}`)?.add(ring);
  let lift = 0;
  const settle = (): void => {
    runner?.position.set(0, plinthHeight + lift * 3.6, 0);
    ring.visible = lift > 0.5;
    ring.scale.setScalar(0.6 + 0.4 * lift);
  };
  settle();
  return {
    pose(risen, seconds, dt) {
      lift += ((risen ? 1 : 0) - lift) * (1 - Math.exp(-1.5 * Math.max(0, dt)));
      settle();
      ring.rotation.z = seconds;
    },
    root,
  };
}
