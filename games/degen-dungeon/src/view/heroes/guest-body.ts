import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Euler,
  FrontSide,
  Group,
  Matrix4,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  RepeatWrapping,
  Skeleton,
  SkinnedMesh,
  type Texture,
  Vector3,
} from "three";

import { bytesOf, decimals } from "../bytes.ts";
import type { Limbs } from "../holding.ts";
import { guestLimbs } from "./guest-limbs.ts";
import { pictureOf } from "../people/body/people.ts";
import type { GuestName } from "../../rules/heroes.ts";
import chaos from "./data/chaos.json" with { type: "json" };
import sid from "./data/sid.json" with { type: "json" };

// A guest's body as it came: its parts on its own skeleton, with its own pictures. Every frame starts from a posture (`own`, a turn for
// each joint in its parent's frame, from `guest-steps.ts`), then turns are laid over it about the body's own side, upright and front, so
// that an angle written for the heroes means the same here. The guests come on one skeleton, so the moves recorded for the first are
// everyone's; what somebody has besides (a tail, a wing) hangs on joints of their own after those.
export const { moves } = sid;
export type GuestMove = keyof typeof moves;
interface Joint {
  readonly at: readonly number[];
  readonly bind: readonly number[];
  readonly name: string;
  readonly parent: number;
  readonly turn: readonly number[];
}
interface Part {
  readonly at: string;
  readonly bone: string;
  readonly bumps?: string;
  readonly colour?: string;
  // Drawn from the front alone: an outline is a dark skin seen only from inside.
  readonly front?: boolean;
  readonly hi: readonly number[];
  readonly index: string;
  readonly lo: readonly number[];
  readonly metal?: string;
  readonly name: string;
  // Its own colour at every corner, laid over its picture if it has one.
  readonly paint?: string;
  readonly rough?: number;
  // The range of a picture laid over and over.
  readonly tile?: readonly number[];
  readonly to: string;
  readonly uv?: string;
  readonly weight: string;
}
interface Guest {
  readonly joints: readonly Joint[];
  readonly parts: readonly Part[];
  // How tall they are as made, to the top of the head (metres): under the crown, for Sid.
  readonly tall: number;
}
const pelvis = sid.bones.findIndex(({ name }) => name === "pelvis");
const soles = ["ball_l", "ball_r", "foot_l", "foot_r"].map((name) =>
  sid.bones.findIndex((joint) => joint.name === name),
);

// The skeleton with joints of somebody's own added, each standing square to the world where it was put.
function withOwn(own: typeof chaos.own): readonly Joint[] {
  const joints: Joint[] = [...sid.bones];
  const stands = (k: number): Matrix4 => {
    const joint = joints[k];
    if (joint === undefined) return new Matrix4();
    return stands(joint.parent).multiply(
      new Matrix4().compose(
        new Vector3().fromArray(joint.at),
        new Quaternion().fromArray(joint.turn),
        new Vector3(1, 1, 1),
      ),
    );
  };
  for (const { name, under, world } of own) {
    const parent = joints.findIndex((joint) => joint.name === under);
    const [x = 0, y = 0, z = 0] = world;
    const [at, turn] = [new Vector3(), new Quaternion()];
    stands(parent)
      .invert()
      .multiply(new Matrix4().makeTranslation(x, y, z))
      .decompose(at, turn, new Vector3());
    joints.push({
      at: at.toArray(),
      bind: [1, 0, 0, 0, 1, 0, 0, 0, 1, -x, -y, -z],
      name,
      parent,
      turn: turn.toArray(),
    });
  }
  return joints;
}
const guests: Readonly<Record<GuestName, Guest>> = {
  Chaos: { joints: withOwn(chaos.own), parts: chaos.parts, tall: 1.965 },
  Sid: { joints: sid.bones, parts: sid.parts, tall: 1.86 },
};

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
  if (part.uv !== undefined) {
    const [u0 = 0, v0 = 0, u1 = 1, v1 = 1] = part.tile ?? [];
    const paper = decimals(
      new Uint16Array(bytesOf(part.uv).buffer),
      (value, k) =>
        k % 2 === 0
          ? u0 + (value / 65_535) * (u1 - u0)
          : v0 + (value / 65_535) * (v1 - v0),
    );
    shape.setAttribute("uv", new BufferAttribute(paper, 2));
  }
  if (part.paint !== undefined) {
    const paint = decimals(
      bytesOf(part.paint),
      (value) => (value / 255) ** 2.2,
    );
    shape.setAttribute("color", new BufferAttribute(paint, 3));
  }
  shape.setAttribute("skinIndex", new BufferAttribute(bytesOf(part.bone), 4));
  const hold = decimals(bytesOf(part.weight), (value) => value / 255);
  shape.setAttribute("skinWeight", new BufferAttribute(hold, 4));
  const index = new Uint16Array(bytesOf(part.index).buffer);
  shape.setIndex(new BufferAttribute(index, 1));
  return shape;
}
function stuffOf(part: Part): MeshStandardMaterial {
  const drawn = (data: string | undefined, colour: boolean): Texture | null => {
    const picture = data === undefined ? null : pictureOf(data, colour);
    if (picture !== null && part.tile !== undefined)
      picture.wrapS = picture.wrapT = RepeatWrapping;
    return picture;
  };
  const metal = drawn(part.metal, false);
  const stuff = new MeshStandardMaterial({
    map: drawn(part.colour, true),
    metalness: metal === null ? 0 : 1,
    metalnessMap: metal,
    roughness: metal === null ? (part.rough ?? 0.5) : 1,
    roughnessMap: metal,
    side: part.front === true ? FrontSide : DoubleSide,
    vertexColors: part.paint !== undefined,
  });
  if (part.bumps !== undefined) {
    stuff.normalMap = drawn(part.bumps, false);
    stuff.normalScale.setScalar(0.7);
  }
  return stuff;
}
const shapes = new Map<string, BufferGeometry>();

export class GuestBody {
  readonly root = new Group();
  readonly tall: number;
  // Each joint's turn in its parent's frame, and where the hips are, before the turns laid over them; and how far the whole body is lifted.
  readonly own: readonly Quaternion[];
  readonly hips = new Vector3();
  lift = 0;
  // How high the hips stand over the feet, standing straight.
  readonly hip: number;
  private readonly bones: readonly Bone[];
  private readonly turns = new Map<number, Quaternion>();
  private readonly joints: readonly Joint[];
  private readonly world: readonly Quaternion[];
  private readonly place: readonly Vector3[];
  private readonly low: number;
  readonly limbs: Limbs;
  private readonly angle = new Euler();
  private readonly back = new Quaternion();

  constructor(name: GuestName) {
    const { joints, parts, tall } = guests[name];
    [this.joints, this.tall] = [joints, tall];
    this.own = joints.map(() => new Quaternion());
    this.world = joints.map(() => new Quaternion());
    this.place = joints.map(() => new Vector3());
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
    for (const part of parts) {
      const known = `${name}/${part.name}`;
      const shape = shapes.get(known) ?? shapeOf(part);
      shapes.set(known, shape);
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
    const k = this.joints.findIndex((joint) => joint.name === name);
    this.turns.set(
      k,
      new Quaternion().setFromEuler(this.angle.set(x, y, z, "YXZ")),
    );
  }

  // Works out every joint from the hips down, the turns laid over it.
  private walk(): void {
    this.joints.forEach(({ parent }, k) => {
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
