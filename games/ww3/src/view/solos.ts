import { Vector3 } from "three";

import { doorAt } from "../world/street.ts";
import { ringCentres } from "./arena/layout.ts";
import type { Act } from "./body/animate.ts";
import type { Shot } from "./camera.ts";
import { danceAt } from "./dances.ts";
import { placeLocals, type Local, type Solo } from "./locals.ts";
import { openingShot } from "./opening.ts";
import type { Stroll } from "./scene3.ts";
import type { Gate } from "./scenes/gate.ts";
import type { Home } from "./scenes/home.ts";
import type { Stores } from "./scenes/stores.ts";
import type { Town } from "./scenes/town.ts";

// The scenes away from the matches, and where each puts the player's wrestler, the locals and the camera: the opening's flight; turning
// in the main ring on the select screen; walking out of the Fate Gate's light once fate has chosen; walking their hometown street, a
// store or their home (the camera following from overhead), or standing there for a card; or dancing a lesson.

export interface Sets {
  readonly gate: Gate;
  readonly home: Home;
  readonly stores: Stores;
  readonly town: Town;
}

export type { Local, Solo } from "./locals.ts";
export { localsOf } from "./locals.ts";

// Puts the scene's wrestler somewhere with an act (and a spin that is not kept), turning to `yaw` if given.
export type Place = (
  act: Act,
  x: number,
  z: number,
  turn?: number,
  yaw?: number,
) => void;

// The walker in place, and the camera following them from overhead: higher on the street, closer indoors.
function strolling(walker: Stroll, place: Place, indoors: boolean): Shot {
  place(
    walker.sitting === true
      ? { pose: "meditate", snap: 0.5 }
      : walker.moving
        ? { gait: 1, pose: "stand" }
        : { pose: "stand" },
    walker.x,
    walker.z,
    0,
    walker.yaw,
  );
  const lead = walker.moving ? 1.1 : 0.3;
  return {
    at: new Vector3(walker.x, 0, walker.z),
    back: walker.sitting === true ? 3.4 : indoors ? 4.8 : 6.2,
    from: new Vector3(-Math.cos(walker.look), 0, -Math.sin(walker.look)),
    kind: "follow",
    lead: new Vector3(
      Math.sin(walker.yaw) * lead,
      0,
      Math.cos(walker.yaw) * lead * 0.6,
    ),
    up: walker.sitting === true ? 2.4 : indoors ? 4.4 : 6.6,
  };
}

export function soloShot(
  now: Solo,
  sets: Sets,
  place: Place,
  local: Local,
  time: number,
): Shot {
  const [ringX, ringZ] = ringCentres[0] ?? [0, 0];
  const breathe = (speed: number): number => (Math.sin(time * speed) + 1) / 2;
  placeLocals(now, local, time);
  switch (now.kind) {
    case "opening":
      return openingShot(time - now.started, time, sets.town, sets.gate);
    case "select":
      place(
        { carry: true, mix: breathe(0.8) * 0.5, next: "flex", pose: "stance" },
        ringX,
        ringZ,
        Math.sin(time * 0.5) * 0.5,
      );
      return { at: new Vector3(ringX, 0, ringZ), kind: "close", turn: 0 };
    case "gate": {
      const open = now.opened < 0 ? 0 : Math.min(1, (time - now.opened) / 1.6);
      sets.gate.update(time, now.hover, open);
      // Nobody stands at the gate until fate has chosen; then they walk out of its light.
      if (now.opened >= 0) {
        const walk = Math.min(1, Math.max(0, (time - now.opened - 1.4) / 1.8));
        place(
          walk < 1 ? { gait: 1, pose: "stand" } : { pose: "flex" },
          0,
          -4.2 + walk * 4.7,
        );
      }
      return {
        at: new Vector3(0, 5.6, -2.6),
        back: 16.6,
        kind: "wide",
        up: -3.4,
      };
    }
    case "town":
      sets.town.set(now.home);
      sets.town.light(now.lit ?? []);
      sets.town.update(time);
      if (now.walker !== undefined) return strolling(now.walker, place, false);
      {
        const [hx, hz] = doorAt(0);
        place(
          { mix: breathe(1), next: "point", pose: "stand" },
          hx * 0.9,
          hz * 0.9,
          0,
          Math.atan2(-hx, -hz),
        );
        return {
          at: new Vector3(hx * 0.92, 1.4, hz * 0.92),
          back: -7.5,
          kind: "wide",
          up: 1.6,
        };
      }
    case "store":
      sets.stores.set(now.store);
      sets.stores.update(time);
      if (now.walker !== undefined) return strolling(now.walker, place, true);
      place(
        { mix: breathe(0.6), next: "point", pose: "stand" },
        -1.2,
        1.6,
        0.3,
      );
      return { at: new Vector3(0, 1.6, -1), back: 8.4, kind: "wide", up: 0.9 };
    case "home":
      sets.home.set(now.tier);
      if (now.walker !== undefined) return strolling(now.walker, place, true);
      place(
        { mix: breathe(0.7), next: "flex", pose: "stand" },
        -1.8,
        -0.4,
        0.4,
      );
      return {
        at: new Vector3(-0.6, 1.5, -1.5),
        back: 6.8,
        kind: "wide",
        up: 0.5,
      };
    case "studio": {
      const step = danceAt(now.dance, time - now.started);
      place(step.act, ringX + step.shift, ringZ, step.turn);
      return {
        at: new Vector3(ringX, 0, ringZ),
        kind: "close",
        turn: Math.sin(time * 0.3) * 0.4,
      };
    }
  }
}
