import {
  AdditiveBlending,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Shape,
} from "three";

import { patience } from "../idle.ts";
import type { Point } from "../rules/types.ts";

// The way, for whoever has stood nine seconds: two arrows of light come up out of the ground before the hero, one after the other, running
// toward where the day's story is, and fade again. They come back every nine seconds until the hero moves, and are gone at the first step.
const shown = 4.2;
const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
// How bright they are, by how long the player has stood.
export function glowAt(idle: number): number {
  if (idle < patience) return 0;
  const since = (idle - patience) % patience;
  return smooth(since / 0.5) * smooth((shown - since) / 0.9);
}

export interface Arrows {
  readonly root: Group;
  // The hero's place (metres), the goal (centimetres), how long they have stood, and the clock.
  show(
    at: { readonly x: number; readonly y: number; readonly z: number },
    goal: Point | null,
    idle: number,
    seconds: number,
  ): void;
}

function arrowShape(grow: number): ExtrudeGeometry {
  const half = 0.62 + grow;
  const flat = new Shape();
  flat.moveTo(0, 0.85 + grow * 1.5);
  flat.lineTo(half, 0.05 - grow);
  flat.lineTo(0.27 + grow, 0.05 - grow);
  flat.lineTo(0.27 + grow, -0.75 - grow);
  flat.lineTo(-0.27 - grow, -0.75 - grow);
  flat.lineTo(-0.27 - grow, 0.05 - grow);
  flat.lineTo(-half, 0.05 - grow);
  flat.closePath();
  // Lying flat, its point ahead (z).
  return new ExtrudeGeometry(flat, {
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    depth: 0.1,
  }).rotateX(Math.PI / 2);
}

export function buildArrows(): Arrows {
  const root = new Group();
  root.name = "way-arrows";
  const make = () => {
    const body = new Mesh(
      arrowShape(0),
      new MeshBasicMaterial({
        color: "#ffe27a",
        toneMapped: false,
        transparent: true,
      }),
    );
    const halo = new Mesh(
      arrowShape(0.17),
      new MeshBasicMaterial({
        blending: AdditiveBlending,
        color: "#ff9d2e",
        depthWrite: false,
        toneMapped: false,
        transparent: true,
      }),
    );
    const arrow = new Group();
    arrow.add(body, halo);
    root.add(arrow);
    return { arrow, body, halo };
  };
  const pair = [make(), make()];
  return {
    root,
    show(at, goal, idle, seconds) {
      const glow = goal === null ? 0 : glowAt(idle);
      root.visible = glow > 0.01;
      if (goal === null || !root.visible) return;
      const [dx, dz] = [goal.x / 100 - at.x, goal.z / 100 - at.z];
      const far = Math.hypot(dx, dz);
      const [ux, uz] = far < 0.5 ? [0, 1] : [dx / far, dz / far];
      root.position.set(at.x, at.y, at.z);
      root.rotation.y = Math.atan2(ux, uz);
      pair.forEach(({ arrow, body, halo }, k) => {
        // Each runs a little ahead and brightens as it goes, the second just after the first.
        const run = (((seconds * 0.9 - k * 0.32) % 1) + 1) % 1;
        const bright = glow * (0.45 + 0.55 * Math.sin(run * Math.PI));
        arrow.position.set(
          0,
          0.5 + 0.5 * smooth(glow),
          1.75 + k * 1.75 + run * 0.4,
        );
        arrow.rotation.x = -0.42;
        arrow.scale.setScalar(0.75 + 0.25 * smooth(glow));
        body.material.opacity = bright;
        halo.material.opacity = bright * 0.55;
      });
    },
  };
}
