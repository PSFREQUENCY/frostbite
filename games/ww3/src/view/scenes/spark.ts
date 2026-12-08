import {
  AdditiveBlending,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PointLight,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
} from "three";

import { paintedTexture } from "../canvas.ts";

import { sparkAt } from "./gate-path.ts";

// The magical spark that leads the way to the Fate Gate: a white-hot core in a soft cyan halo, a few sparkles circling it, a trail of
// fading light behind it along its way, and a light of its own that washes the rock and crystals it passes.

const trailLength = 28;
const light = (colour: string, opacity: number): MeshBasicMaterial =>
  new MeshBasicMaterial({
    blending: AdditiveBlending,
    color: colour,
    depthWrite: false,
    fog: false,
    opacity,
    transparent: true,
  });

export interface Spark {
  readonly group: Group;
  // The spark `u` along its way (0 to 1), or gone (below 0).
  update(u: number, time: number): void;
}

export function createSpark(): Spark {
  const group = new Group();
  const core = new Mesh(new SphereGeometry(0.22, 16, 12), light("#ffffff", 1));
  // The halo: a soft round glow that always faces the camera, brightest in the middle and fading to nothing at its edge.
  const halo = new Sprite(
    new SpriteMaterial({
      blending: AdditiveBlending,
      color: "#9ff6ff",
      depthWrite: false,
      fog: false,
      map: paintedTexture(64, 64, (ink, width, height) => {
        const fade = ink.createRadialGradient(
          width / 2,
          height / 2,
          0,
          width / 2,
          height / 2,
          width / 2,
        );
        fade.addColorStop(0, "rgba(255, 255, 255, 1)");
        fade.addColorStop(0.35, "rgba(160, 246, 255, 0.5)");
        fade.addColorStop(1, "rgba(160, 246, 255, 0)");
        ink.fillStyle = fade;
        ink.fillRect(0, 0, width, height);
      }),
      transparent: true,
    }),
  );
  const glow = new PointLight("#9ff6ff", 30, 26, 1.6);
  const dot = new SphereGeometry(0.07, 6, 4);
  const sparkles = new InstancedMesh(dot, light("#e8ffff", 0.9), 6);
  const trail = new InstancedMesh(dot, light("#9ff6ff", 0.7), trailLength);
  group.add(core, halo, glow, sparkles, trail);
  const place = new Object3D();
  return {
    group,
    update(u, time) {
      group.visible = u >= 0;
      if (!group.visible) return;
      const { at } = sparkAt(u);
      core.position.copy(at);
      halo.position.copy(at);
      halo.scale.setScalar(2.4 + Math.sin(time * 9) * 0.25);
      glow.position.copy(at);
      for (let n = 0; n < 6; n += 1) {
        const turn = time * 4 + (n / 6) * Math.PI * 2;
        place.position.set(
          at.x + Math.cos(turn) * 0.6,
          at.y + Math.sin(turn * 1.3 + n) * 0.4,
          at.z + Math.sin(turn) * 0.6,
        );
        place.scale.setScalar(1);
        place.updateMatrix();
        sparkles.setMatrixAt(n, place.matrix);
      }
      sparkles.instanceMatrix.needsUpdate = true;
      for (let n = 0; n < trailLength; n += 1) {
        place.position.copy(sparkAt(u - (n + 1) * 0.0025).at);
        place.position.y += Math.sin(time * 6 + n) * 0.05;
        place.scale.setScalar(Math.max(0.05, 2.2 * (1 - n / trailLength)));
        place.updateMatrix();
        trail.setMatrixAt(n, place.matrix);
      }
      trail.instanceMatrix.needsUpdate = true;
    },
  };
}
