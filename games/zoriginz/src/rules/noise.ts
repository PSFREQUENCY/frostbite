import { stepInt } from "@frostbite/game-sdk/seeded";

// Whole-number hashing and value noise, so the endless world is a pure function of the seed and two coordinates: a place is the same
// every time it is visited, on every engine, and nothing about a place far away needs to be kept until someone goes there.

// A 32-bit avalanche (the finaliser of MurmurHash3): every input bit changes about half the output bits.
export function mix(value: number): number {
  let h = value >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

// A whole number from 0 to 2^32 - 1 for a seed, a place and a purpose (`salt`).
export function hash(seed: number, x: number, y: number, salt: number): number {
  const place =
    Math.imul(x | 0, 0x27d4eb2f) ^
    Math.imul(y | 0, 0x165667b1) ^
    Math.imul(salt | 0, 0x9e3779b1);
  return mix((seed >>> 0) ^ mix(place));
}

// A whole number in [0, below) for a seed, a place and a purpose.
export const pick = (
  seed: number,
  x: number,
  y: number,
  salt: number,
  below: number,
): number => hash(seed, x, y, salt) % below;

// A smooth step from 0 to 1024 as `t` goes from 0 to `span`.
function smooth(t: number, span: number): number {
  return Math.trunc((t * t * (3 * span - 2 * t) * 1024) / (span * span * span));
}

// Value noise from 0 to 1023: random heights on a lattice `spacing` chunks apart, blended smoothly between them.
export function valueNoise(
  seed: number,
  x: number,
  y: number,
  spacing: number,
  salt: number,
): number {
  const gx = Math.floor(x / spacing);
  const gy = Math.floor(y / spacing);
  const corner = (dx: number, dy: number): number =>
    hash(seed, gx + dx, gy + dy, salt) & 1023;
  const wx = smooth(x - gx * spacing, spacing);
  const wy = smooth(y - gy * spacing, spacing);
  const top =
    corner(0, 0) + Math.trunc(((corner(1, 0) - corner(0, 0)) * wx) / 1024);
  const bottom =
    corner(0, 1) + Math.trunc(((corner(1, 1) - corner(0, 1)) * wx) / 1024);
  return top + Math.trunc(((bottom - top) * wy) / 1024);
}

// A small generator kept in a number, for a place's own randomness (its people, its works): the same place always gives the same.
export interface Draw {
  readonly next: (below: number) => number;
}

export function drawFrom(start: number): Draw {
  let state = start >>> 0 || 7;
  return {
    next(below) {
      const step = stepInt(state, below);
      state = step.state;
      return step.value;
    },
  };
}
