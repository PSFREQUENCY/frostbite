import { Vector3, type Camera } from "three";

import { symbols } from "../ui/feed-words.ts";

import type { Shot } from "./camera.ts";
import type { Scene3 } from "./scene3.ts";
import { gateScale, symbolWorld, type Gate } from "./scenes/gate.ts";
import type { Place } from "./solos.ts";

// The Fate Gate on screen. While the player chooses, a small figure walks the length of the cave up the lines of light and stops
// before the gate, looking up at it, so its size can be felt; the camera stands far back to take in the whole gate. Once fate is asked
// the doors swing open on the light, the wrestler fate picked walks out of it and stands, and then the camera rushes into the light
// (the picture goes white: `show.ts`) and the Road flies down to their start pad.

export const rushFrom = 2.9;
const door = -4 * gateScale;
let since = -1;
let seen = -1;

export function atTheGate(
  now: Extract<Scene3, { kind: "gate" }>,
  gate: Gate,
  place: Place,
  time: number,
): Shot {
  // The walk up starts again whenever the gate comes back on screen.
  if (time - seen > 0.5) since = time;
  seen = time;
  const open = now.opened < 0 ? 0 : Math.min(1, (time - now.opened) / 1.6);
  gate.update(time, now.hover, open);
  if (now.opened < 0) {
    const walked = Math.min(1, (time - since) / 14);
    place(
      walked < 1
        ? { gait: 1, pose: "stand" }
        : { face: "focus", pose: "stand" },
      0,
      20 + (door + 9 - 20) * walked,
      0,
      Math.PI,
    );
    return { at: new Vector3(0, 13, -10), back: 74, kind: "wide", up: 4 };
  }
  const t = time - now.opened;
  const out = Math.min(1, Math.max(0, (t - 1.2) / 1.6));
  place(
    out < 1 ? { gait: 1, pose: "stand" } : { pose: "flex" },
    0,
    door + out * 8,
  );
  const rush = Math.max(0, t - rushFrom);
  return {
    at: new Vector3(0, 6 + rush * 2, door + 6 - rush * 6),
    back: Math.max(2, 18 - rush * 14),
    kind: "wide",
    up: -1,
  };
}

// Fate's light: how white the picture goes as the camera rushes into the open gate (0 to 2, past 1 blinding; the flash fades once the
// town is on screen).
export const gateWhite = (now: Scene3, time: number): number =>
  now.kind === "gate" && now.opened >= 0
    ? Math.max(0, Math.min(2, (time - now.opened - rushFrom) / 0.65))
    : 0;

// Where the gate's symbols are on screen, 0 to 1 across and down, while it is showing (none otherwise).
export function gateSpots(
  showing: Scene3,
  camera: Camera,
): readonly (readonly [number, number])[] {
  if (showing.kind !== "gate") return [];
  return symbols.map((_, at) => {
    const spot = symbolWorld(at).project(camera);
    return [(spot.x + 1) / 2, (1 - spot.y) / 2] as const;
  });
}
