import { Vector3 } from "three";

import type { Shot } from "./camera.ts";
import type { Gate } from "./scenes/gate.ts";
import { tunnel } from "./scenes/gate-cave.ts";
import type { Town } from "./scenes/town.ts";

// The opening: a night flight round the hometown's ring, its spire and its neon, sweeping down toward the fronts; then a cut to the dark
// and a long swoop down to the mouth of the crystal tunnel that leads to the Fate Gate, ending exactly where the gate's own shot begins.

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
  gate.update(time, { holo: 0, hover: lit % 21, open: 0, spark: -1 });
  const swoop = ease(k);
  // Down out of the dark to the mouth of the long tunnel, ending where the gate's own flight down it begins.
  return {
    from: new Vector3(
      mix(-10, 0, swoop),
      mix(tunnel.y + 22, tunnel.y, swoop),
      mix(tunnel.far + 70, tunnel.far - 6, swoop),
    ),
    kind: "fly",
    look: new Vector3(
      0,
      tunnel.y,
      mix(tunnel.far - 10, tunnel.far - 26, swoop),
    ),
  };
}
