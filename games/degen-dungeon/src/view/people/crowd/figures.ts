import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Quaternion,
  SphereGeometry,
  Uint16BufferAttribute,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import {
  bindingsOf,
  coarser,
  placeOf,
  shapeOf,
  type PackedPerson,
} from "../body/people.ts";
import { scalpOf } from "../hair/roots.ts";
import { noise } from "../palette.ts";
import { danceJoint } from "./steps.ts";

// The figures a crowd is made of (after the 3D people kit's crowd): people from the same files as anybody else, in far fewer triangles,
// all of one piece, with hair hung on the head. Three or four make a crowd of hundreds, as nobody looks for twins in it.
type Hung = (x: number, y: number) => readonly (readonly [string, number])[];
const onHead: Hung = () => [["head", 1]];

// Only where it is, which way it faces, what it hangs on and its colour (and whose that is: 0 as it comes, 1 each one's own top, a half
// each one's own trousers), so shapes of every make can be joined.
function plainOf(
  shape: BufferGeometry,
  colour: string,
  dyed: number,
  hung?: Hung,
): BufferGeometry {
  const plain = new BufferGeometry();
  const at = shape.getAttribute("position");
  if (hung === undefined) {
    plain.setAttribute("bone", shape.getAttribute("skinIndex"));
    plain.setAttribute("much", shape.getAttribute("skinWeight"));
  } else {
    const bone = new Uint16Array(at.count * 4);
    const much = new Float32Array(at.count * 4);
    for (let i = 0; i < at.count; i += 1) {
      const most = [...hung(at.getX(i), at.getY(i))]
        .sort(([, a], [, b]) => b - a)
        .slice(0, 4);
      const all = most.reduce((sum, [, share]) => sum + share, 0);
      most.forEach(([joint, share], k) => {
        bone[i * 4 + k] = danceJoint(joint);
        much[i * 4 + k] = share / Math.max(1e-6, all);
      });
    }
    plain.setAttribute("bone", new Uint16BufferAttribute(bone, 4));
    plain.setAttribute("much", new Float32BufferAttribute(much, 4));
  }
  const { b, g, r } = new Color(colour);
  const tint = new Float32Array(at.count * 4);
  for (let i = 0; i < at.count; i += 1) tint.set([r, g, b, dyed], i * 4);
  plain.setAttribute("tint", new Float32BufferAttribute(tint, 4));
  plain.setAttribute("position", at);
  plain.setAttribute("normal", shape.getAttribute("normal"));
  plain.setIndex(shape.index);
  return plain;
}

// The middle of somebody's skull, as they were modelled.
const headOf = (packed: PackedPerson): Vector3 => {
  const head = bindingsOf(packed).get("head");
  const at = placeOf(packed.hair.centre);
  return head === undefined ? at : at.applyMatrix4(head.clone().invert());
};

export interface Tufts {
  readonly colour?: string;
  readonly long?: number;
  readonly many?: number;
  readonly seed?: number;
  readonly size?: number;
  readonly spread?: readonly [number, number, number];
  readonly up?: number;
}
// Hair of so many tufts round a head, each standing out from it: round ones (`long` 1) for a cloud of curls, long ones (5) for locs.
export function tufts(
  packed: PackedPerson,
  {
    colour = "#1d100b",
    long = 1,
    many = 120,
    seed = 3,
    size = 0.05,
    spread = [0.19, 0.17, 0.165],
    up = 0.07,
  }: Tufts = {},
): BufferGeometry[] {
  const random = noise(seed);
  const at = headOf(packed).add(new Vector3(0, up, -0.03));
  return Array.from({ length: many }, (_, k) => {
    const high = 1 - ((k + 0.5) / many) * 1.35;
    const a = k * 2.39996;
    const flat = Math.sqrt(Math.max(0, 1 - high * high));
    const way = new Vector3(Math.cos(a) * flat, high, Math.sin(a) * flat);
    const one = new SphereGeometry(size * (0.8 + random() * 0.45), 5, 3);
    one.scale(1, long * (0.8 + random() * 0.4), 1);
    one.applyQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way),
    );
    one.translate(
      at.x + way.x * spread[0],
      at.y + way.y * spread[1],
      at.z + way.z * spread[2],
    );
    return plainOf(one, colour, 0, onHead);
  });
}

// Hair close to the head, over the whole scalp it was measured on: by itself a crop, and under a cloud what keeps a figure from being
// bald between the tufts.
export function close(
  packed: PackedPerson,
  colour = "#1d100b",
  thick = 0.017,
): BufferGeometry[] {
  const head = bindingsOf(packed).get("head");
  const home = head === undefined ? null : head.clone().invert();
  const { roots } = scalpOf(packed);
  const every = Math.max(1, Math.floor(roots.length / 48));
  return roots
    .filter((_, k) => k % every === 0)
    .map(({ at, out }) => {
      const one = new SphereGeometry(thick * 1.5, 4, 3);
      one.scale(1, 0.6, 1);
      one.applyQuaternion(
        new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), out),
      );
      one.translate(at.x, at.y, at.z);
      if (home !== null) one.applyMatrix4(home);
      return plainOf(one, colour, 0, onHead);
    });
}

function puffed(shape: BufferGeometry, by: number): void {
  const at = shape.getAttribute("position");
  const out = shape.getAttribute("normal");
  for (let i = 0; i < at.count; i += 1)
    at.setXYZ(
      i,
      at.getX(i) + out.getX(i) * by,
      at.getY(i) + out.getY(i) * by,
      at.getZ(i) + out.getZ(i) * by,
    );
}

export interface Colours {
  readonly bottom?: string;
  readonly shoes?: string;
  readonly skin?: string;
  readonly top?: string;
}
// Somebody as one shape: `colours` for skin, top, bottom and shoes; the top takes each one's own colour over it. `cell` is how
// coarse (metres): 0.02 from ten steps off, 0.05 far away.
export function figureOf(
  packed: PackedPerson,
  {
    add = [],
    cell = 0.024,
    colours = {},
    face = 0.01,
  }: {
    readonly add?: readonly BufferGeometry[];
    readonly cell?: number;
    readonly colours?: Colours;
    readonly face?: number;
  } = {},
): BufferGeometry {
  const joints = packed.names.map(danceJoint);
  const skin = colours.skin ?? "#8a5636";
  const tones: Readonly<Record<string, string>> = {
    arms: skin,
    bare: skin,
    bottom: colours.bottom ?? "#4a4e36",
    face: skin,
    shoes: colours.shoes ?? "#2b211b",
    top: colours.top ?? "#94958f",
  };
  const parts = packed.parts
    .filter(({ name }) => name in tones)
    .map((part) => {
      const shape = coarser(
        shapeOf(part, (joint) => joints[joint] ?? 0),
        part.name === "face" ? Math.min(cell * 0.6, face) : cell,
      );
      // So coarse a body would come through its own clothes: they stand off it, the shirt over the trousers.
      if (part.name === "top") puffed(shape, 0.004 + cell * 0.32);
      if (part.name === "bottom") puffed(shape, cell * 0.12);
      return plainOf(
        shape,
        tones[part.name] ?? skin,
        part.name === "top" ? 1 : part.name === "bottom" ? 0.5 : 0,
      );
    });
  return mergeGeometries([...parts, ...add]);
}
