import { unzlibSync } from "three/examples/jsm/libs/fflate.module.js";

import type { Build } from "./rig.ts";

// Reads a person as `art/people/squeeze.py` packs them. Every part's triangles are walked edge to edge, so each new corner is guessed from
// the triangle it is joined to, and only how far off the guess was is kept, a column at a time.
interface SqueezedPart {
  // Where, in the index, a part's second half starts (a shirt's sleeves, which a jacket hides).
  readonly first?: number | undefined;
  readonly looks?:
    | Readonly<Record<string, readonly (number | string)[] | undefined>>
    | undefined;
  readonly low: readonly number[];
  readonly name: string;
  readonly points: number;
  readonly span: number;
  readonly thirds: number;
  readonly triangles: number;
  readonly uvLow: readonly number[];
  readonly uvSpan: number;
}
interface Measured {
  readonly build: Build;
  readonly ears: readonly (readonly number[])[];
  readonly eyes: readonly (readonly number[])[];
  readonly frames: Readonly<Record<string, readonly number[]>>;
  readonly height: number;
  readonly legs: number;
  readonly names: readonly string[];
  readonly offsets: Readonly<Record<string, readonly number[]>>;
  readonly pictures: { readonly look: string; readonly skin: string };
}
interface Scalped {
  readonly centre: readonly number[];
  readonly low: readonly number[];
  readonly span: number;
  readonly unit: number;
}
export interface SqueezedPerson extends Measured {
  readonly data: string;
  readonly hair: Scalped & { readonly many: number };
  readonly parts: readonly SqueezedPart[];
}

// A part unpacked: places in metres, the way each corner faces, what it hangs on, its colour (as square roots, which spend the numbers
// where the eye does) and its place in the picture.
export interface Look {
  readonly far: number;
  readonly move: Int8Array;
  readonly on: Uint16Array;
}
export interface PackedPart {
  readonly at: Float32Array;
  readonly bone: Uint8Array;
  readonly first?: number | undefined;
  readonly index: Uint16Array;
  readonly looks: Readonly<Record<string, Look | undefined>>;
  readonly name: string;
  readonly to: Float32Array;
  readonly tone: Uint8Array;
  readonly uv: Float32Array;
  readonly weight: Uint8Array;
}
export interface PackedPerson extends Measured {
  readonly hair: Scalped & {
    readonly at: Uint16Array;
    readonly deep: Uint8Array;
    readonly to: Int8Array;
  };
  readonly parts: readonly PackedPart[];
}

const none = 255;
const get = (list: ArrayLike<number>, k: number): number => list[k] ?? 0;
const signed = (byte: number): number => (byte > 127 ? byte - 256 : byte);

type Column = (long: number) => Uint8Array;
// The triangles, and for each corner the three it was guessed from (the corner before it, where there was no triangle to go by).
function walk(part: SqueezedPart, column: Column) {
  const { first, points, thirds, triangles } = part;
  const edge = column(triangles);
  const [low, high] = [column(thirds), column(thirds)];
  const index = new Uint16Array(triangles * 3);
  const from = new Int32Array(points * 3);
  let ring = new Int32Array(64 * 3);
  let [edges, known, read] = [0, 0, 0];
  const corner = (a: number, b: number, c: number): number => {
    const back = get(low, read) + get(high, read) * 256;
    read += 1;
    if (back > 0) return known - back;
    from.set([a, b, c], known * 3);
    known += 1;
    return known - 1;
  };
  const keep = (a: number, b: number, c: number): void => {
    ring.set([a, b, c], (edges % 64) * 3);
    edges += 1;
  };
  for (let t = 0; t < triangles; t += 1) {
    if (first !== undefined && t * 3 === first) {
      ring = new Int32Array(64 * 3);
      edges = 0;
    }
    const back = get(edge, t);
    let a: number;
    let b: number;
    let c: number;
    if (back === none) {
      a = corner(known - 1, known - 1, known - 1);
      b = corner(known - 1, known - 1, known - 1);
      c = corner(known - 1, known - 1, known - 1);
      keep(a, b, c);
    } else {
      const slot = ((edges - 1 - back) % 64) * 3;
      // The edge as the triangle before had it, and the corner across from it.
      const [p, q, r] = [
        get(ring, slot),
        get(ring, slot + 1),
        get(ring, slot + 2),
      ];
      [a, b] = [q, p];
      c = corner(p, q, r);
    }
    keep(b, c, a);
    keep(c, a, b);
    index.set([a, b, c], t * 3);
  }
  return { from, index };
}

function partOf(part: SqueezedPart, column: Column): PackedPart {
  const { points } = part;
  const { from, index } = walk(part, column);
  // Whole numbers guessed as a + b - c, off by a zigzag of so much.
  const guessed = (
    wide: number,
    low: readonly number[],
    span: number,
  ): Float32Array => {
    const whole = new Int32Array(points * wide);
    for (let axis = 0; axis < wide; axis += 1) {
      const [little, big] = [column(points), column(points)];
      for (let k = 0; k < points; k += 1) {
        const zig = get(little, k) + get(big, k) * 256;
        const off = zig % 2 === 1 ? -(zig + 1) / 2 : zig / 2;
        const at = (corner: number): number =>
          corner < 0 ? 0 : get(whole, corner * wide + axis);
        whole[k * wide + axis] =
          off +
          at(get(from, k * 3)) +
          at(get(from, k * 3 + 1)) -
          at(get(from, k * 3 + 2));
      }
    }
    return Float32Array.from(
      whole,
      (n, k) => get(low, k % wide) + (n / 4_095) * span,
    );
  };
  // Bytes that go on from the first corner they were guessed from.
  const alike = (wide: number): Uint8Array => {
    const bytes = new Uint8Array(points * wide);
    for (let axis = 0; axis < wide; axis += 1) {
      const off = column(points);
      for (let k = 0; k < points; k += 1) {
        const a = get(from, k * 3);
        bytes[k * wide + axis] =
          get(off, k) + (a < 0 ? 0 : get(bytes, a * wide + axis));
      }
    }
    return bytes;
  };
  const at = guessed(3, part.low, part.span);
  const uv = guessed(2, part.uvLow, part.uvSpan);
  // The way each corner faces, laid flat on an eight-sided star.
  const flat = [0, 1].map(() => {
    const off = column(points);
    const whole = new Uint8Array(points);
    for (let k = 0; k < points; k += 1) {
      const of = (corner: number): number =>
        corner < 0 ? 0 : get(whole, corner);
      whole[k] =
        get(off, k) +
        Math.floor((of(get(from, k * 3)) + of(get(from, k * 3 + 1))) / 2);
    }
    return whole;
  });
  const to = new Float32Array(points * 3);
  for (let k = 0; k < points; k += 1) {
    let x = (get(flat[0] ?? [], k) - 127) / 127;
    let y = (get(flat[1] ?? [], k) - 127) / 127;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0)
      [x, y] = [
        (1 - Math.abs(y)) * (x >= 0 ? 1 : -1),
        (1 - Math.abs(x)) * (y >= 0 ? 1 : -1),
      ];
    const long = Math.hypot(x, y, z);
    to.set([x / long, y / long, z / long], k * 3);
  }
  const hung = alike(8);
  const bone = new Uint8Array(points * 4);
  const weight = new Uint8Array(points * 4);
  for (let k = 0; k < points; k += 1) {
    bone.set(hung.subarray(k * 8, k * 8 + 4), k * 4);
    weight.set(hung.subarray(k * 8 + 4, k * 8 + 8), k * 4);
  }
  const tone = alike(3);
  const looks: Record<string, Look> = {};
  for (const [name, entry] of Object.entries(part.looks ?? {})) {
    const [far, many] = [Number(entry?.[0] ?? 0), Number(entry?.[1] ?? 0)];
    const [little, big] = [column(many), column(many)];
    let last = 0;
    const on = Uint16Array.from(
      little,
      (byte, k) => (last += byte + get(big, k) * 256),
    );
    const move = new Int8Array(many * 3);
    for (let axis = 0; axis < 3; axis += 1) {
      let now = 0;
      column(many).forEach((byte, k) => {
        now = signed((now + byte) & 255);
        move[k * 3 + axis] = now;
      });
    }
    looks[name] = { far, move, on };
  }
  const { first, name } = part;
  return { at, bone, first, index, looks, name, to, tone, uv, weight };
}

export function bytesOf(base64: string): ArrayBuffer {
  const letters = atob(base64);
  return Uint8Array.from(letters, (letter) => letter.charCodeAt(0)).buffer;
}

export function unpackPerson(squeezed: SqueezedPerson): PackedPerson {
  const raw = unzlibSync(
    Uint8Array.from(atob(squeezed.data), (letter) => letter.charCodeAt(0)),
  );
  let read = 0;
  const column: Column = (long) => raw.subarray(read, (read += long));
  const parts = squeezed.parts.map((part) => partOf(part, column));
  const { centre, low, many, span, unit } = squeezed.hair;
  // (Copied out, to lie where two-byte numbers may.)
  const at = new Uint16Array(column(many * 6).slice().buffer);
  const to = new Int8Array(column(many * 3).slice().buffer);
  const deep = column(many).slice();
  return {
    build: squeezed.build,
    ears: squeezed.ears,
    eyes: squeezed.eyes,
    frames: squeezed.frames,
    hair: { at, centre, deep, low, span, to, unit },
    height: squeezed.height,
    legs: squeezed.legs,
    names: squeezed.names,
    offsets: squeezed.offsets,
    parts,
    pictures: squeezed.pictures,
  };
}
