import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { createBase, type Base, type Kind } from "./base.ts";
import { clothOf } from "./cloth.ts";
import { buildFace, type Face } from "./face.ts";
import type { Frame } from "./frame.ts";
import { createHair, type Hair } from "./hair.ts";
import { at, joints } from "./joints.ts";
import type { Look } from "./look.ts";
import { bodyMaterial } from "./material.ts";
import { regions } from "./shape.ts";
import { inkedSkin } from "./toon.ts";

// A person, built: a skeleton of 66 joints, the melted body dressed in the person's colours, cloth that swings (a robe, a cloak, an
// apron), and a head made the way Peaceful Savage makes its family's: sculpted, its features painted on, real eyes that look about and
// blink, coily hair grown from the scalp. Everything is painted in soft bands with a gold rim and inked round.
export interface Body {
  readonly bones: readonly Bone[];
  readonly face: Face;
  readonly frame: Frame;
  readonly group: Group;
  readonly hair: Hair;
  readonly look: Look;
  readonly mesh: SkinnedMesh;
  readonly pieces: SkinnedMesh;
  detail(high: boolean): void;
  dispose(): void;
}

const bases = new Map<string, Base>();
// The melted body of a build at a detail, melted the first time it is asked for and shared after.
export function baseFor(kind: Kind, high: boolean): Base {
  const key = `${kind}:${String(high)}`;
  const kept = bases.get(key);
  if (kept !== undefined) return kept;
  const made = createBase(kind, high ? 1.35 : 2.5);
  bases.set(key, made);
  return made;
}

// The body's mesh in this person's colours: the shared shape, joints and builds, with colours of their own.
function dressed(base: Base, look: Look): BufferGeometry {
  const source = base.geometry;
  const geometry = new BufferGeometry();
  for (const name of ["position", "normal", "skinIndex", "skinWeight"])
    geometry.setAttribute(name, source.getAttribute(name));
  geometry.setIndex(source.getIndex());
  geometry.morphAttributes = source.morphAttributes;
  geometry.morphTargetsRelative = source.morphTargetsRelative;
  const region = source.getAttribute("region");
  const blend = source.getAttribute("blend");
  const occlusion = source.getAttribute("occlusion");
  const palette = regions.map((name) => new Color(look.colours[name]));
  const count = region.count;
  const colours = new Float32Array(count * 3);
  const mixed = new Color();
  for (let index = 0; index < count; index += 1) {
    const a = region.getX(index);
    const b = region.getY(index);
    const t = blend.getX(index);
    mixed
      .copy(palette[a] ?? mixed)
      .lerp(palette[b] ?? mixed, t)
      .multiplyScalar(occlusion.getX(index));
    colours.set([mixed.r, mixed.g, mixed.b], index * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.boundingSphere = source.boundingSphere;
  return geometry;
}

export function createBody(look: Look, seed: number, id: number): Body {
  const kind: Kind = look.age === "child" ? "child" : "adult";
  const low = baseFor(kind, false);
  const frame = low.frame;
  const bones = joints.map((spec, index) => {
    const bone = new Bone();
    bone.name = spec.name;
    bone.position.copy(frame.local[index] ?? new Vector3());
    bone.quaternion.copy(frame.rest[index] ?? new Quaternion());
    return bone;
  });
  joints.forEach((spec, index) => {
    const bone = bones[index];
    const parent = spec.parent === null ? undefined : bones[at(spec.parent)];
    if (bone !== undefined && parent !== undefined) parent.add(bone);
  });
  const group = new Group();
  const root = bones[0] ?? new Bone();
  group.add(root);
  group.updateMatrixWorld(true);
  const skeleton = new Skeleton(bones);
  const coloured = new Map<boolean, BufferGeometry>([
    [false, dressed(low, look)],
  ]);
  const mesh = new SkinnedMesh(coloured.get(false), bodyMaterial);
  mesh.frustumCulled = false;
  group.add(mesh);
  mesh.bind(skeleton);
  mesh.morphTargetInfluences =
    kind === "adult" ? [Math.max(-0.6, look.broad), look.feminine] : [];
  // The ink round the body and its cloth, a little finer on a child.
  const ink = kind === "child" ? 0.0032 : 0.0038;
  const outline = inkedSkin(mesh.geometry, skeleton, ink);
  group.add(outline);
  // Cloth, when the person wears any: one skinned mesh for all of it.
  const cloth = clothOf(frame, look);
  const merged = cloth.length > 0 ? mergeGeometries(cloth) : null;
  const pieces = new SkinnedMesh(merged ?? new BufferGeometry(), bodyMaterial);
  pieces.frustumCulled = false;
  pieces.bind(skeleton);
  if (merged !== null) group.add(pieces, inkedSkin(merged, skeleton, ink));
  const head = bones[at("head")] ?? root;
  const face = buildFace(
    look,
    head,
    0.112 * frame.proportions.head,
    seed + id * 131,
  );
  const hair = createHair(look, seed + id * 977, head, face);
  group.scale.setScalar(look.height);
  let high = false;
  return {
    bones,
    face,
    detail(on) {
      if (on === high) return;
      high = on;
      let geometry = coloured.get(on);
      if (geometry === undefined) {
        geometry = dressed(baseFor(kind, on), look);
        coloured.set(on, geometry);
      }
      mesh.geometry = geometry;
      outline.geometry = geometry;
      mesh.castShadow = on;
      pieces.castShadow = on;
      hair.detail(on);
    },
    dispose() {
      group.removeFromParent();
      hair.dispose();
      face.dispose();
      for (const geometry of coloured.values()) geometry.dispose();
      pieces.geometry.dispose();
      skeleton.dispose();
    },
    frame,
    group,
    hair,
    look,
    mesh,
    pieces,
  };
}
