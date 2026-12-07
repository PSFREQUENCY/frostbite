import {
  DoubleSide,
  Mesh,
  MeshToonMaterial,
  PlaneGeometry,
  type Bone,
  type Object3D,
} from "three";

import type { Look } from "../../roster/looks.ts";
import { lettering, paintedTexture } from "../canvas.ts";
import type { Girth } from "./extras.ts";
import { at } from "./joints.ts";
import type { Frame } from "./frame.ts";

// A wrestler's emblem, an original glyph in a ring of their colours (never anyone's logo): painted once a look, shown on the chest of
// any top that covers it, on the front of the trunks, and on the face of their medallion when they have one.
const emblems = new Map<string, MeshToonMaterial | null>();

export function emblemMaterial(look: Look): MeshToonMaterial | null {
  const key = `${look.mark}|${look.colours.join("")}`;
  const known = emblems.get(key);
  if (known !== undefined) return known;
  const [, second, accent] = look.colours;
  const texture = paintedTexture(128, 128, (ink, width, height) => {
    ink.fillStyle = second;
    ink.beginPath();
    ink.arc(width / 2, height / 2, width * 0.44, 0, Math.PI * 2);
    ink.fill();
    ink.lineWidth = 7;
    ink.strokeStyle = accent;
    ink.stroke();
    lettering(
      ink,
      look.mark,
      width / 2,
      height / 2 + 3,
      look.mark.length > 2 ? 40 : 60,
      accent,
    );
  });
  const material =
    texture === null
      ? null
      : new MeshToonMaterial({
          alphaTest: 0.5,
          map: texture,
          side: DoubleSide,
          transparent: false,
        });
  emblems.set(key, material);
  return material;
}

const plane = new PlaneGeometry(1, 1);

// The emblem on the chest (over a top) and on the trunks, each riding its joint.
export function logosOf(
  look: Look,
  frame: Frame,
  girth: Girth,
  bones: readonly Bone[],
  chestCovered: boolean,
): Object3D[] {
  const material = emblemMaterial(look);
  if (material === null) return [];
  const { torso, width } = frame.proportions;
  const placed: Object3D[] = [];
  const put = (
    bone: string,
    x: number,
    y: number,
    z: number,
    size: number,
  ): void => {
    const joint = bones[at(bone)];
    if (joint === undefined) return;
    const decal = new Mesh(plane, material);
    decal.position.set(x, y, z);
    decal.scale.setScalar(size);
    joint.add(decal);
    placed.push(decal);
  };
  if (chestCovered && look.extra !== "chain")
    put("chest", 0, 0.03 * torso, 0.158 * width * girth.chest, 0.1);
  put("pelvis", 0, -0.02 * torso, 0.128 * width * girth.waist, 0.065);
  return placed;
}
