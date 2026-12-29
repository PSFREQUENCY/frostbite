import { unzlibSync } from "three/examples/jsm/libs/fflate.module.js";
import { BufferAttribute, BufferGeometry, Color, SRGBColorSpace } from "three";

import { bytesOf } from "../bytes.ts";

// The modelled things of the city, made in Blender (`art/kit/`) and packed small: places and normals in whole numbers, how shut in each
// corner is (baked by rays), and which finish it has. A finish is a colour, how rough and how metal it is, whether it takes the thing's own
// paint, how brightly it is lit, its weave, whether it is glass, and the axle it turns about. `material.ts` draws them all.
export interface Packed {
  // How many corners its faces have, and how many points it has.
  readonly corners: number;
  readonly data: string;
  readonly finishes: readonly (readonly (number | string)[])[];
  readonly from: readonly number[];
  readonly points: number;
  // Each part's stretch of the faces: "body", "glass", and any part that moves on its own ("door", "rotor").
  readonly spans: Readonly<Record<string, readonly number[]>>;
  readonly to: readonly number[];
}

const at = (list: ArrayLike<number>, k: number): number => list[k] ?? 0;

// One thing whole, all its parts in one geometry. Its numbers are kept as small differences, a column at a time, squeezed.
export function unpack(packed: Packed): BufferGeometry {
  const raw = unzlibSync(bytesOf(packed.data));
  const many = packed.points;
  let read = 0;
  const column = (long: number): Uint8Array =>
    raw.subarray(read, (read += long));
  const wide = (long: number): Uint16Array => {
    const [low, high] = [column(long), column(long)];
    let last = 0;
    const made = new Uint16Array(long);
    for (let k = 0; k < long; k += 1)
      made[k] = last = (last + at(low, k) + at(high, k) * 256) & 0xff_ff;
    return made;
  };
  const narrow = (long: number): Uint8Array => {
    let last = 0;
    return column(long).map((byte) => (last = (last + byte) & 255));
  };
  const place = [wide(many), wide(many), wide(many)];
  const turns = [narrow(many), narrow(many), narrow(many)];
  const marks = column(many);
  const light = narrow(many);
  const position = new Float32Array(many * 3);
  const normal = new Float32Array(many * 3);
  const colour = new Float32Array(many * 3);
  const finish = new Float32Array(many * 4);
  const extra = new Float32Array(many * 2);
  const axle = new Float32Array(many * 3);
  for (let axis = 0; axis < 3; axis += 1) {
    const low = at(packed.from, axis);
    const size = (at(packed.to, axis) - low) / 4_095;
    for (let k = 0; k < many; k += 1) {
      position[k * 3 + axis] = low + at(place[axis] ?? [], k) * size;
      const byte = at(turns[axis] ?? [], k);
      normal[k * 3 + axis] = (byte > 127 ? byte - 256 : byte) / 127;
    }
  }
  const tint = new Color();
  const looks = packed.finishes.map((look) => {
    tint.setStyle(String(look[0]), SRGBColorSpace);
    return { colour: tint.toArray(), of: look.map(Number) };
  });
  for (let k = 0; k < many; k += 1) {
    const look = looks[at(marks, k)];
    if (look === undefined) continue;
    const [, rough = 0.6, metal = 0, paint = 0, glow = 0, weave = 0] = look.of;
    colour.set(look.colour, k * 3);
    finish.set([rough, metal, paint, glow], k * 4);
    extra.set([at(light, k) / 255, weave], k * 2);
    axle.set([at(look.of, 7), at(look.of, 8), at(look.of, 9)], k * 3);
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(position, 3));
  shape.setAttribute("normal", new BufferAttribute(normal, 3));
  shape.setAttribute("color", new BufferAttribute(colour, 3));
  shape.setAttribute("finish", new BufferAttribute(finish, 4));
  shape.setAttribute("extra", new BufferAttribute(extra, 2));
  shape.setAttribute("axle", new BufferAttribute(axle, 3));
  shape.setIndex(new BufferAttribute(wide(packed.corners), 1));
  shape.computeBoundingSphere();
  return shape;
}

// Only some of a thing's parts, sharing its points.
export function partsOf(
  whole: BufferGeometry,
  packed: Packed,
  wanted: (part: string) => boolean,
): BufferGeometry | null {
  const faces = whole.index?.array ?? [];
  const kept = Object.entries(packed.spans).flatMap(
    ([part, [from = 0, many = 0]]) =>
      wanted(part) ? [...faces.slice(from, from + many)] : [],
  );
  if (kept.length === 0) return null;
  const shape = new BufferGeometry();
  for (const [name, attribute] of Object.entries(whole.attributes))
    shape.setAttribute(name, attribute);
  shape.setIndex(new BufferAttribute(Uint16Array.from(kept), 1));
  shape.boundingSphere = whole.boundingSphere;
  return shape;
}
