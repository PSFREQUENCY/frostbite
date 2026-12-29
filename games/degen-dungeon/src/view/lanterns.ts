import {
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type ShaderMaterial,
} from "three";

import { spotNamed } from "../rules/places.ts";
import { hash } from "./hash.ts";
import { lanternPaper } from "./prints.ts";
import {
  bagShape,
  flameShape,
  flameSkin,
  haloSkin,
  paperSkin,
  writeOn,
} from "./sky-lantern.ts";

// The lantern night: after dark, thousands of paper lanterns with fire in them (`sky-lantern.ts`) drift up from the Old Floe and over the city, every one somebody's message to
// the crypto gods, glowing warm against the sky. The hero's own lantern, with what the player wrote on it, rises from the lantern ground
// once the wish is made, and the camera can follow it up.
export interface Lanterns {
  readonly root: Group;
  // How dark it is (0 day, 1 night), the clock, and whether the hero's own lantern is up (and since when, in seconds).
  // The nearest to `eye` (metres) are drawn in full.
  show(
    night: number,
    seconds: number,
    sent: number | null,
    eye?: { readonly x: number; readonly z: number },
  ): void;
  // Writes the player's message on the hero's lantern.
  write(message: string): void;
  // Where the hero's own lantern is now (metres), for the camera.
  where(): readonly [number, number, number];
}

const count = 2_000;
const nearMost = 150;
const matrix = new Matrix4();
const spin = new Quaternion();
const tilt = new Euler();
const at = new Vector3();
const scale = new Vector3();
const ground = spotNamed("lanterns") ?? { x: 30_000, z: 6_000 };
const [gx, gz] = [ground.x / 100, ground.z / 100];

export function buildLanterns(): Lanterns {
  const root = new Group();
  root.name = "lanterns";
  // The nearest in every crease and flame, the rest of the sky's in fewer folds of the same paper.
  const paper = paperSkin();
  const fire = flameSkin();
  const air = haloSkin();
  const crowd = (
    name: string,
    shape: BufferGeometry,
    skin: ShaderMaterial,
    most: number,
  ) => {
    const mesh = new InstancedMesh(shape, skin, most);
    mesh.name = name;
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const close = crowd("lantern-near", bagShape(24, 14), paper, nearMost);
  const flames = crowd("lantern-flames", flameShape(), fire, nearMost);
  const many = crowd("lantern-sky", bagShape(8, 5), paper, count);
  const halo = crowd("lantern-glow", new PlaneGeometry(3.4, 3.4), air, count);
  const own = paperSkin();
  const mine = new Mesh(bagShape(40, 24), own);
  mine.name = "my-lantern";
  mine.scale.setScalar(1.35);
  mine.add(
    new Mesh(flameShape(), fire),
    new Mesh(new PlaneGeometry(3.4, 3.4), air),
  );
  root.add(mine);
  let place: readonly [number, number, number] = [gx, 2, gz];
  return {
    root,
    show(night, seconds, sent, eye = { x: gx, z: gz }) {
      root.visible = night > 0.02;
      if (!root.visible) return;
      for (const { uniforms } of [paper, fire, air, own])
        if (uniforms.uTime !== undefined) uniforms.uTime.value = seconds;
      let nigh = 0;
      let far = 0;
      for (let index = 0; index < count; index += 1) {
        // Each rises from somewhere in the park and drifts east on the wind, then starts again: a slow loop that never ends.
        const rate = 0.5 + hash(index, 1, 3) * 0.9;
        const life = 220 / rate;
        const age = (seconds + hash(index, 2, 3) * life) % life;
        const angle = hash(index, 3, 3) * Math.PI * 2;
        const spread = 6 + hash(index, 4, 3) * 50;
        const x =
          gx +
          Math.cos(angle) * spread +
          age * 0.35 +
          Math.sin(age * 0.4 + index) * 1.5;
        const z = gz + Math.sin(angle) * spread + age * 0.12;
        const y = 1.5 + age * rate * night;
        const shown = night * Math.min(1, age / 4);
        const size = shown * (0.8 + hash(index, 6, 3) * 0.45);
        const tip = Math.sin(seconds * 0.7 + index) * 0.09;
        matrix.compose(
          at.set(x, y, z),
          spin.setFromEuler(tilt.set(tip, index, tip * 0.7)),
          scale.setScalar(Math.max(0.001, size)),
        );
        halo.setMatrixAt(index, matrix);
        if (
          nigh < nearMost &&
          Math.hypot(x - eye.x, z - eye.z) + Math.max(0, y - 12) < 46
        ) {
          close.setMatrixAt(nigh, matrix);
          flames.setMatrixAt(nigh, matrix);
          nigh += 1;
        } else {
          many.setMatrixAt(far, matrix);
          far += 1;
        }
      }
      close.count = nigh;
      flames.count = nigh;
      many.count = far;
      for (const mesh of [close, flames, many, halo])
        mesh.instanceMatrix.needsUpdate = true;
      mine.visible = sent !== null;
      if (sent === null) return;
      const up = Math.max(0, seconds - sent);
      place = [
        gx + Math.sin(up * 0.5) * 0.6 + up * 0.2,
        1.6 + up * 0.9,
        gz + up * 0.05,
      ];
      mine.position.set(...place);
      mine.rotation.y = up * 0.3;
    },
    where: () => place,
    write(message) {
      const texture = lanternPaper(
        message.trim() === "" ? "wagmi" : message.trim(),
      );
      if (texture !== null) writeOn(own, texture);
    },
  };
}
