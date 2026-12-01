import {
  AdditiveBlending,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
} from "three";

import { archonLight } from "../screen/palette.ts";
import { createBody, type Body } from "./body/build.ts";
import { bodyMaterial } from "./body/material.ts";
import { createAnimator, type Animator } from "./body/motion.ts";
import { wandererLook } from "./body/look.ts";
import type { PoseName } from "./body/poses.ts";
import { glowTexture } from "./peaks.ts";

// An Archon in the flesh of light: a robed giant nine metres tall, built on the same skeleton as every person (so it breathes, turns
// its head to the wanderer and moves its hands as it speaks), clothed in its own colours and lit from within, crowned with turning
// rings, floating over the summit's plateau.
export interface Archon3d {
  readonly group: Group;
  update(
    dt: number,
    time: number,
    archon: number,
    pose: PoseName | null,
    wanderer: Vector3,
    plateau: Vector3,
    speaking: boolean,
  ): void;
}

export function createArchon3d(seed: number): Archon3d {
  const group = new Group();
  group.visible = false;
  const glow = glowTexture();
  let body: Body | null = null;
  let animator: Animator | null = null;
  let shown = -1;
  const rings = [0, 1, 2].map((index) => {
    const ring = new Mesh(
      new TorusGeometry(2.6 + index * 1.3, 0.05 + index * 0.02, 8, 96),
      new MeshBasicMaterial({
        blending: AdditiveBlending,
        color: "#ffffff",
        depthWrite: false,
        transparent: true,
      }),
    );
    group.add(ring);
    return ring;
  });
  const halo = new Sprite(
    new SpriteMaterial({
      blending: AdditiveBlending,
      color: "#ffffff",
      depthWrite: false,
      map: glow,
      opacity: 0.9,
    }),
  );
  halo.scale.setScalar(26);
  group.add(halo);
  const dress = (archon: number): void => {
    body?.dispose();
    const light = archonLight[archon] ?? archonLight[0];
    const own = wandererLook(seed, 90 + archon);
    const look = {
      ...own,
      beard: false,
      cape: light?.top ?? "#ffffff",
      hair: "wrap" as const,
      height: 1,
      robe: light?.bottom ?? "#ffffff",
      wrap: light?.mist ?? "#ffffff",
    };
    const made = createBody(look, seed, 900 + archon);
    const mist = new Color(light?.mist ?? "#ffffff");
    const material = bodyMaterial.clone();
    material.onBeforeCompile = bodyMaterial.onBeforeCompile;
    material.emissive = mist;
    material.emissiveIntensity = 0.55;
    made.mesh.material = material;
    made.pieces.material = material;
    // The face, the eyes and the wrap are its own, and glow more softly than the body, so its features still read.
    made.group.traverse((part) => {
      const own = part instanceof Mesh ? part.material : null;
      if (own instanceof MeshToonMaterial && own !== material) {
        own.emissive.copy(mist);
        own.emissiveIntensity = 0.3;
      }
    });
    made.group.scale.setScalar(5.2);
    made.detail(true);
    group.add(made.group);
    body = made;
    animator = createAnimator(made, 31 + archon);
    for (const ring of rings)
      if (ring.material instanceof MeshBasicMaterial)
        ring.material.color.set(light?.mist ?? "#ffffff").multiplyScalar(2.2);
    halo.material.color.set(light?.mist ?? "#ffffff");
  };
  return {
    group,
    update(dt, time, archon, pose, wanderer, plateau, speaking) {
      group.visible = archon >= 0;
      if (archon < 0) return;
      if (archon !== shown) {
        dress(archon);
        shown = archon;
      }
      const toward = wanderer.clone().sub(plateau).setY(0);
      const facing = Math.atan2(toward.x, toward.z);
      const hover = plateau
        .clone()
        .add(new Vector3(0, 2.4 + Math.sin(time * 0.8) * 0.35, 0));
      animator?.update({
        dt,
        ground: () => hover.y,
        heading: facing,
        look: wanderer.clone().add(new Vector3(0, 1.5, 0)),
        mood: "calm",
        pose: pose ?? "protect",
        position: hover,
        speaking,
      });
      const crown = hover.clone().add(new Vector3(0, 9.6, 0));
      halo.position.copy(crown);
      rings.forEach((ring, index) => {
        ring.position.copy(crown).add(new Vector3(0, -1.2 - index * 2.6, 0));
        ring.rotation.set(
          Math.PI / 2 + Math.sin(time * 0.3 + index) * 0.35,
          time * (0.2 + index * 0.13),
          0,
        );
      });
    },
  };
}
