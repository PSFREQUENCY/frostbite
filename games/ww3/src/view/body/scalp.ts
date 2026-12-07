import { SphereGeometry, type BufferGeometry } from "three";

import type { Put } from "./kit.ts";

// The scalp's helpers for hair: a fixed scatter (so a wrestler's hair is the same every build) and the cap over the skull at the roots.

// A fixed scatter, so a wrestler's hair is the same every time it is built.
export function scatter(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

// A cap over the top and back of the skull that stops above the brows: part of a ball, tipped back (or only its right half).
const caps = new Map<string, BufferGeometry>();
export function capShape(reach: number, half = false): BufferGeometry {
  const key = `${String(reach)}${half ? "h" : ""}`;
  const known = caps.get(key);
  if (known !== undefined) return known;
  const made = half
    ? new SphereGeometry(1, 12, 14, -Math.PI / 2, Math.PI, 0, Math.PI * reach)
    : new SphereGeometry(1, 22, 14, 0, Math.PI * 2, 0, Math.PI * reach);
  caps.set(key, made);
  return made;
}

export function cap(put: Put, colour: string, size = 1.07, reach = 0.6): void {
  put(
    capShape(reach),
    { colour, ink: 0.7 },
    { at: [0, 0.04, -0.03], size: [size, size, size], turn: [-0.42, 0, 0] },
  );
}
