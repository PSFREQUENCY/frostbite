import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Euler,
  Group,
  Matrix4,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Vector3,
} from "three";

import { bytesOf, decimals } from "../bytes.ts";
import type { Limbs } from "../holding.ts";
import { guestLimbs } from "./guest-limbs.ts";
import { pictureOf } from "../people/body/people.ts";
import packed from "./data/sid.json" with { type: "json" };

// A guest's body as it came: its parts on its own skeleton, with its own pictures. Every frame starts from a posture (`own`, a turn for
// each joint in its parent's frame, from `guest-steps.ts`), then turns are laid over it about the body's own side, upright and front, so
// that an angle written for the heroes means the same here.
export const { moves } = packed;
export type GuestMove = keyof typeof moves;
export const joints = packed.bones;
const pelvis = joints.findIndex(({ name }) => name === "pelvis");
const soles = ["ball_l", "ball_r", "foot_l", "foot_r"].map((name) =>
  joints.findIndex((joint) => joint.name === name),
);

type Part = (typeof packed.parts)[number];
function shapeOf(part: Part): BufferGeometry {
  const shape = new BufferGeometry();
  const at = new Uint16Array(bytesOf(part.at).buffer);
  const [lo, hi] = [part.lo, part.hi];
  const place = decimals(at, (value, k) => {
    const from = lo[k % 3] ?? 0;
    return from + (value / 65_535) * ((hi[k % 3] ?? 0) - from);
  });
  shape.setAttribute("position", new BufferAttribute(place, 3));
  const facing = decimals(
    new Int8Array(bytesOf(part.to).buffer),
    (value) => value / 127,
  );
  shape.setAttribute("normal", new BufferAttribute(facing, 3));
  const paper = decimals(
    new Uint16Array(bytesOf(part.uv).buffer),
    (value) => value / 65_535,
  );
  shape.setAttribute("uv", new BufferAttribute(paper, 2));
  shape.setAttribute("skinIndex", new BufferAttribute(bytesOf(part.bone), 4));
  const hold = decimals(bytesOf(part.weight), (value) => value / 255);
  shape.setAttribute("skinWeight", new BufferAttribute(hold, 4));
  const index = new Uint16Array(bytesOf(part.index).buffer);
  shape.setIndex(new BufferAttribute(index, 1));
  return shape;
}
function stuffOf(part: Part): MeshStandardMaterial {
  const metal = part.metal === undefined ? null : pictureOf(part.metal, false);
  const stuff = new MeshStandardMaterial({
    map: pictureOf(part.colour, true),
    metalness: metal === null ? 0 : 1,
    metalnessMap: metal,
    roughness: metal === null ? 0.5 : 1,
    roughnessMap: metal,
    side: 2,
  });
  if (part.bumps !== undefined) {
    stuff.normalMap = pictureOf(part.bumps, false);
    stuff.normalScale.setScalar(0.7);
  }
  return stuff;
}
const shapes = new Map<string, BufferGeometry>();

export class GuestBody {
  readonly root = new Group();
  // Each joint's turn in its parent's frame, and where the hips are, before the turns laid over them; and how far the whole body is lifted.
  readonly own: readonly Quaternion[] = joints.map(() => new Quaternion());
  readonly hips = new Vector3();
  lift = 0;
  // How high the hips stand over the feet, standing straight.
  readonly hip: number;
  private readonly bones: readonly Bone[];
  private readonly turns = new Map<number, Quaternion>();
  private readonly world: readonly Quaternion[] = joints.map(
    () => new Quaternion(),
  );
  private readonly place: readonly Vector3[] = joints.map(() => new Vector3());
  private readonly low: number;
  readonly limbs: Limbs;
  private readonly angle = new Euler();
  private readonly back = new Quaternion();

  constructor() {
    this.bones = joints.map(({ at, name, turn }, k) => {
      const bone = new Bone();
      bone.name = name;
      bone.position.fromArray(at);
      bone.quaternion.fromArray(turn);
      this.own[k]?.copy(bone.quaternion);
      return bone;
    });
    joints.forEach(({ parent }, k) => {
      const bone = this.bones[k];
      if (bone !== undefined) (this.bones[parent] ?? this.root).add(bone);
    });
    this.hips.copy(this.bones[pelvis]?.position ?? new Vector3());
    const skeleton = new Skeleton(
      [...this.bones],
      joints.map(({ bind: b }) => {
        const n = (at: number): number => b[at] ?? 0;
        // prettier-ignore
        return new Matrix4().set(
          n(0), n(3), n(6), n(9),
          n(1), n(4), n(7), n(10),
          n(2), n(5), n(8), n(11),
          0, 0, 0, 1,
        );
      }),
    );
    for (const part of packed.parts) {
      const shape = shapes.get(part.name) ?? shapeOf(part);
      shapes.set(part.name, shape);
      const mesh = new SkinnedMesh(shape, stuffOf(part));
      mesh.name = part.name;
      mesh.bind(skeleton, new Matrix4());
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.root.add(mesh);
    }
    this.limbs = guestLimbs((name) => this.bone(name));
    this.walk();
    this.low = this.lowest();
    this.hip = (this.place[pelvis]?.y ?? 1) - this.low;
  }

  bone(name: string): Object3D {
    return this.bones.find((one) => one.name === name) ?? this.root;
  }

  private lowest(): number {
    return Math.min(...soles.map((k) => this.place[k]?.y ?? 0));
  }

  // Lays a turn over a joint: forward, round to the left, and over to its side (radians).
  turn(name: string, x: number, y = 0, z = 0): void {
    const k = joints.findIndex((joint) => joint.name === name);
    this.turns.set(
      k,
      new Quaternion().setFromEuler(this.angle.set(x, y, z, "YXZ")),
    );
  }

  // Works out every joint from the hips down, the turns laid over it.
  private walk(): void {
    joints.forEach(({ parent }, k) => {
      const [bone, own, world, place] = [
        this.bones[k],
        this.own[k],
        this.world[k],
        this.place[k],
      ];
      if (!bone || !own || !world || !place) return;
      const [up, from] = [this.world[parent], this.place[parent]];
      const extra = this.turns.get(k);
      if (k === pelvis) bone.position.copy(this.hips);
      world.copy(own);
      if (up !== undefined) world.premultiply(up);
      if (extra !== undefined) world.premultiply(extra);
      bone.quaternion.copy(world);
      if (up !== undefined)
        bone.quaternion.premultiply(this.back.copy(up).invert());
      place.copy(bone.position);
      if (up !== undefined && from !== undefined)
        place.applyQuaternion(up).add(from);
    });
  }

  // Puts the posture on the bones; `planted` stands it on its lowest foot.
  settle(planted: boolean): void {
    this.walk();
    this.turns.clear();
    this.root.position.y = this.lift + (planted ? this.low - this.lowest() : 0);
  }
}
