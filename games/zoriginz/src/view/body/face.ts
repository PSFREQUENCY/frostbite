import {
  type BufferGeometry,
  Color,
  type Material,
  Mesh,
  Object3D,
  type Texture,
  Vector3,
} from "three";

import { buildEye, type Eye, irisTexture } from "./eyes.ts";
import type { Look } from "./look.ts";
import { buildPortrait } from "./portrait.ts";
import { type Head, headOf } from "./sculpt.ts";
import { earGeometry, headGeometry, type Painted } from "./skull.ts";
import { inked, inkMaterial, toon } from "./toon.ts";

// The face, made the way Peaceful Savage makes its family's: a sculpted head (skull, cheeks, jaw and chin, brow, a nose with its wings,
// the lips) with its features painted on (brows, the lines of the nose, the lips and the mouth of each feeling), real eyes set in its
// sockets that look about and blink, and ears, all inked round. It sits on the head joint, `size` metres to a unit of the head.
export interface Face {
  // How shut the lids are (0 open, 1 shut).
  blink(closed: number): void;
  // How raised the brows are (below 0, their inner ends lift in worry) and how far their inner ends are drawn down.
  brows(lift: number, frown: number): void;
  dispose(): void;
  readonly head: Head;
  look(yaw: number, pitch: number): void;
  // From the head's own units to the head joint's space (the hair is placed the same way).
  place(at: Vector3): Vector3;
  show(painted: Painted): void;
  readonly size: number;
}

// How open the upper lid sits for each feeling, and where the lower lid rests (smiles lift it).
const lidsFor: Readonly<Record<Painted, readonly [number, number]>> = {
  calm: [-0.6, 0.8],
  open: [-0.92, 0.84],
  smile: [-0.62, 0.56],
  smirk: [-0.58, 0.66],
  worry: [-0.74, 0.76],
};

let shell: BufferGeometry | null = null;

export function buildFace(
  look: Look,
  joint: Object3D,
  size: number,
  seed: number,
): Face {
  const shape = headOf(look.face);
  const portrait = buildPortrait(look, shape.layout, look.face.young, seed);
  // The deeper the skin, the more its high planes catch the light (none on the lightest, whose form shows without it).
  const lightness = new Color(look.skin).getHSL({ h: 0, l: 0, s: 0 }).l;
  const sheen = Math.max(0, 0.9 - lightness * 4.5);
  const skin = toon({ color: look.skin, rim: 0.22, sheen, soft: true });
  const painted = toon({
    color: "#ffffff",
    map: portrait.texture,
    rim: 0.22,
    sheen,
    soft: true,
  });
  const skinShape = headGeometry(shape);
  const plainShape = headGeometry(shape, true);
  const head = new Mesh(skinShape, painted);
  head.castShadow = true;
  head.add(new Mesh(plainShape, inkMaterial(0.04)));
  const frame = new Object3D();
  frame.position.set(0, size * 0.88, 0.005);
  frame.scale.setScalar(size);
  joint.add(frame);
  frame.add(head);
  shell ??= earGeometry();
  for (const s of [1, -1] as const) {
    const { at, size: big } = shape.ear(s);
    const ear = new Mesh(shell, skin);
    ear.scale.set(s * big, big, big);
    ear.position.copy(at).add(new Vector3(s * 0.03, 0, 0));
    ear.rotation.y = s * -0.45;
    inked(ear, 0.1);
    frame.add(ear);
  }
  // The lids: the skin a shade deeper, as it is where it folds, and no gold rim (which would ring each eye).
  const lid = toon({
    color: new Color(look.skin).multiplyScalar(0.9),
    rim: 0,
    soft: true,
  });
  const iris = irisTexture(seed, look.eyes);
  const eyes: Eye[] = ([1, -1] as const).map((side) => {
    const socket = shape.eye(side);
    const eye = buildEye({
      flick: look.feminine > 0.5,
      iris,
      lid,
      side,
      size: shape.layout.eye,
    });
    eye.root.position.copy(socket.centre);
    eye.root.quaternion.setFromUnitVectors(
      new Vector3(0, 0, 1),
      socket.forward,
    );
    frame.add(eye.root);
    return eye;
  });
  let expression: Painted = "calm";
  let lift = 0;
  let frown = 0;
  const show = (next: Painted): void => {
    expression = next;
    portrait.paint(next, lift, frown);
  };
  show("calm");
  const owned: (Material | Texture)[] = [
    skin,
    painted,
    lid,
    iris,
    portrait.texture,
  ];
  return {
    blink(closed) {
      const shut = Math.min(1, Math.max(0, closed));
      const [upper, lower] = lidsFor[expression];
      for (const eye of eyes) eye.lids(upper + (0.3 - upper) * shut, lower);
    },
    brows(nextLift, nextFrown) {
      lift = nextLift;
      frown = nextFrown;
    },
    dispose() {
      frame.removeFromParent();
      skinShape.dispose();
      plainShape.dispose();
      for (const eye of eyes) eye.dispose();
      for (const thing of owned) thing.dispose();
    },
    head: shape,
    look(yaw, pitch) {
      for (const eye of eyes) eye.look(yaw, pitch);
    },
    place: (at) =>
      new Vector3(at.x * size, (at.y + 0.88) * size, at.z * size + 0.005),
    show,
    size,
  };
}
