import { Vector3 } from "three";

import type { Shot } from "./camera.ts";
import type { Scene3 } from "./scene3.ts";
import { gateScale, tunnel } from "./scenes/gate-cave.ts";
import { sparkAt, stand } from "./scenes/gate-path.ts";
import type { Gate } from "./scenes/gate.ts";
import type { Place } from "./solos.ts";

// The Fate Gate on screen. A magical spark comes down the long crystal tunnel, weaving between the crystals, out into the cave and
// round the huge gate, and the camera flies after it all the way; it settles over the spot before the doors, where a small figure has
// walked up the lines of light, and becomes the hologram of the symbol the player is on, close up, turning through four dimensions as
// the arrows or Tab move from symbol to symbol. Once fate is asked, the hologram bursts, the doors swing open on the light, the wrestler
// fate picked walks out of it, and the camera rushes into the light (the picture goes white: `show.ts`) before the Road flies down to
// their start pad.

export const rushFrom = 2.9;
const door = -4 * gateScale;
// How long the spark's flight takes, in seconds.
const flight = 11;
let since = -1;
let seen = -1;
let first = -1;

const ease = (t: number): number => {
  const f = Math.max(0, Math.min(1, t));
  return f * f * (3 - 2 * f);
};

const gateMid = new Vector3(0, 16, door);
const closeFrom = new Vector3(0, 3, stand + 15.8);
const closeLook = new Vector3(0, 6, stand - 0.2);

// The camera after the spark: a little behind and above it, looking just past it; in the cave it stands out from the gate and turns
// toward it, so the gate stays in the picture as the spark goes round; and as the spark comes in to land it eases back to the close-up.
function following(u: number): Shot {
  const { ahead, at } = sparkAt(u);
  const inCave = ease((tunnel.mouth + 10 - at.z) / 20);
  const away = at.clone().sub(gateMid).setY(0).normalize();
  const from = at
    .clone()
    .addScaledVector(ahead, -5.5)
    .add(new Vector3(0, 1.3, 0))
    .addScaledVector(away, 6 * inCave);
  const look = at
    .clone()
    .addScaledVector(ahead, 2)
    .lerp(gateMid, 0.55 * inCave);
  const landing = ease((u - 0.84) / 0.16);
  return {
    from: from.lerp(closeFrom, landing),
    kind: "fly",
    look: look.lerp(closeLook, landing),
  };
}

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
  if (now.hover !== first) since = Math.min(since, time - flight);
  const t = time - since;
  const open = now.opened < 0 ? 0 : Math.min(1, (time - now.opened) / 1.6);
  // Slow to start and to settle, quick between.
  const u = now.opened >= 0 ? -1 : t < flight ? ease(t / flight) : -1;
  const holo = now.opened >= 0 ? 1 : ease((t - flight + 0.2) / 1);
  gate.update(time, { holo, hover: now.hover, open, spark: u });
  if (now.opened < 0) {
    const walked = ease((t - flight * 0.45) / (flight * 0.55));
    place(
      walked < 1
        ? { gait: 1, pose: "stand" }
        : { face: "focus", pose: "stand" },
      0,
      tunnel.mouth - 12 + (stand - tunnel.mouth + 12) * walked,
      0,
      Math.PI,
    );
    if (u >= 0 && u < 1) return following(u);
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
