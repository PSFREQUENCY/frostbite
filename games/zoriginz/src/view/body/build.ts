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
import { faceOf } from "./face.ts";
import type { Frame } from "./frame.ts";
import { createHair, type Hair } from "./hair.ts";
import { at, joints } from "./joints.ts";
import type { Look } from "./look.ts";
import { bodyMaterial } from "./material.ts";
import { regions, type Region } from "./shape.ts";

// A person, built: a skeleton of 66 joints, the melted body dressed in the person's colours, a face (eyes that turn, lids that blink,
// brows and lips that move), cloth that swings (a robe, a cloak, an apron) and hair. One material draws every body and piece; each
// reads its colour and roughness from its vertices and gets a soft warm rim, so people stand out from the land.
export interface Body {
  readonly bones: readonly Bone[];
  readonly frame: Frame;
  readonly group: Group;
  readonly hair: Hair;
  readonly look: Look;
  readonly mesh: SkinnedMesh;
  readonly pieces: SkinnedMesh;
  detail(high: boolean): void;
  dispose(): void;
}

const roughness: Readonly<Record<Region, number>> = {
  belt: 0.55,
  boots: 0.5,
  collar: 0.85,
  cuff: 0.8,
  forearm: 0.85,
  shin: 0.9,
  shirt: 0.88,
  skin: 0.55,
  sleeve: 0.88,
  trousers: 0.9,
};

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

// The body's mesh in this person's colours: the shared shape, joints and builds, with colour and roughness of their own.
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
  const rough = new Float32Array(count);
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
    rough[index] =
      (roughness[regions[a] ?? "skin"] ?? 0.8) * (1 - t) +
      (roughness[regions[b] ?? "skin"] ?? 0.8) * t;
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.setAttribute("rough", new BufferAttribute(rough, 1));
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
  const pieces = new SkinnedMesh(
    mergeGeometries([...faceOf(frame, look), ...clothOf(frame, look)]) ??
      new BufferGeometry(),
    bodyMaterial,
  );
  pieces.frustumCulled = false;
  group.add(pieces);
  pieces.bind(skeleton);
  const hair = createHair(
    look,
    seed,
    id,
    bones[at("head")] ?? root,
    bones[at("jaw")] ?? root,
    frame.proportions.head,
  );
  group.scale.setScalar(look.height);
  let high = false;
  return {
    bones,
    detail(on) {
      if (on === high) return;
      high = on;
      let geometry = coloured.get(on);
      if (geometry === undefined) {
        geometry = dressed(baseFor(kind, on), look);
        coloured.set(on, geometry);
      }
      mesh.geometry = geometry;
      mesh.castShadow = on;
      pieces.castShadow = on;
      hair.detail(on);
    },
    dispose() {
      group.removeFromParent();
      hair.dispose();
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
