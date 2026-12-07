import { Vector3 } from "three";

import type { Shot } from "./camera.ts";
import type { Gate } from "./scenes/gate.ts";
import type { Town } from "./scenes/town.ts";

// The opening: a night flight round the hometown's ring, its spire and its neon, sweeping down toward the fronts; then a cut to the sky
// over the Fate Gate and a long swoop down to its doors while its twenty-one symbols light one after another, ending exactly where the
// gate's own shot begins.

// When the flight cuts from the street to the gate, and when it ends (seconds).
export const openingCut = 4.6;
export const openingLength = 10;

const ease = (t: number): number => 1 - (1 - t) ** 3;
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

// Which set the opening shows at `t` seconds in.
export const openingPlace = (t: number): "town" | "gate" =>
  t < openingCut ? "town" : "gate";

export function openingShot(
  t: number,
  time: number,
  town: Town,
  gate: Gate,
): Shot {
  if (t < openingCut) {
    town.set(2);
    town.light([]);
    town.update(time);
    const k = t / openingCut;
    const angle = mix(0.4, 2.6, k);
    const radius = mix(34, 14, ease(k));
    return {
      from: new Vector3(
        Math.cos(angle) * radius,
        mix(26, 6, ease(k)),
        Math.sin(angle) * radius,
      ),
      kind: "fly",
      look: new Vector3(
        Math.cos(angle + 0.7) * 18,
        mix(10, 4, k),
        Math.sin(angle + 0.7) * 18,
      ),
    };
  }
  const k = Math.min(1, (t - openingCut) / (openingLength - openingCut - 1));
  const lit = Math.floor((t - openingCut) * 5);
  gate.update(time, lit % 21, 0);
  const swoop = ease(k);
  return {
    from: new Vector3(
      mix(-14, 0, swoop),
      mix(24, 2.2, swoop),
      mix(52, 14, swoop),
    ),
    kind: "fly",
    look: new Vector3(0, mix(8, 5.6, swoop), mix(-8, -2.6, swoop)),
  };
}
