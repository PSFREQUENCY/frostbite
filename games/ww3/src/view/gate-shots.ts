import { Vector3 } from "three";

import type { Shot } from "./camera.ts";
import type { Scene3 } from "./scene3.ts";
import { tunnel } from "./scenes/gate-cave.ts";
import { gateScale, type Gate } from "./scenes/gate.ts";
import type { Place } from "./solos.ts";

// The Fate Gate on screen. The camera comes down the long crystal tunnel into the cave and finds a small figure walking up the lines
// of light to the gate, so its size can be felt; at its foot the figure stops, and the symbol the player is on rises over them as a
// giant hologram, close up, turning through four dimensions as the arrows or Tab move from symbol to symbol. Once fate is asked, the
// hologram bursts, the doors swing open on the light, the wrestler fate picked walks out of it, and the camera rushes into the light
// (the picture goes white: `show.ts`) before the Road flies down to their start pad.

export const rushFrom = 2.9;
const door = -4 * gateScale;
// Where the figure stops before the doors, and the hologram over them.
const stand = door + 10;
const holoAt = [0, 7.6, stand] as const;
// The flight down the tunnel, and the walk up to the gate, in seconds.
const flight = 5;
const arrive = 9;
let since = -1;
let seen = -1;
let first = -1;

const ease = (t: number): number => {
  const f = Math.max(0, Math.min(1, t));
  return f * f * (3 - 2 * f);
};

export function atTheGate(
  now: Extract<Scene3, { kind: "gate" }>,
  gate: Gate,
  place: Place,
  time: number,
): Shot {
  // The way in starts again whenever the gate comes back on screen; moving to another symbol jumps to the close-up.
  if (time - seen > 0.5) {
    since = time;
    first = now.hover;
  }
  seen = time;
  if (now.hover !== first) since = Math.min(since, time - arrive);
  const t = time - since;
  const open = now.opened < 0 ? 0 : Math.min(1, (time - now.opened) / 1.6);
  const holo = now.opened >= 0 ? 1 : ease((t - arrive + 1) / 1.2);
  gate.update(time, now.hover, open, holo, holoAt);
  if (now.opened < 0) {
    const walked = ease((t - 2) / (arrive - 2));
    place(
      walked < 1
        ? { gait: 1, pose: "stand" }
        : { face: "focus", pose: "stand" },
      0,
      tunnel.mouth - 10 + (stand - tunnel.mouth + 10) * walked,
      0,
      Math.PI,
    );
    if (t < flight) {
      const f = ease(t / flight);
      const from = new Vector3(
        Math.sin(t * 0.9) * 2,
        tunnel.y + f * 6,
        tunnel.far - 6 - f * (tunnel.far - 6 - tunnel.mouth + 8),
      );
      return {
        from,
        kind: "fly",
        look: from
          .clone()
          .add(new Vector3(0, -1, -20))
          .lerp(new Vector3(0, 14, door), f),
      };
    }
    if (t < arrive)
      return { at: new Vector3(0, 13, -10), back: 74, kind: "wide", up: 4 };
    return {
      at: new Vector3(0, 6, stand - 0.2),
      back: 16,
      kind: "wide",
      up: -3,
    };
  }
  const out = ease((time - now.opened - 1.2) / 1.6);
  place(
    out < 1 ? { gait: 1, pose: "stand" } : { pose: "flex" },
    0,
    door + out * (stand - door),
  );
  const rush = Math.max(0, time - now.opened - rushFrom);
  return {
    at: new Vector3(0, 6 + rush * 2, stand - 4 - rush * 6),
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
