import { Vector3 } from "three";

import { roster } from "../roster/index.ts";
import { homes } from "../rules/fighter-types.ts";
import { ringCentres } from "./arena/layout.ts";
import type { Act } from "./body/animate.ts";
import type { Shot } from "./camera.ts";
import { danceAt } from "./dances.ts";
import type { Scene3 } from "./scene3.ts";
import type { Gate } from "./scenes/gate.ts";
import type { Home } from "./scenes/home.ts";
import type { Stores } from "./scenes/stores.ts";
import type { Town } from "./scenes/town.ts";

// The scenes away from the matches, and where each puts the player's wrestler, the locals and the camera: turning in the main ring on
// the select screen, in front of the Fate Gate (walking out of its light when fate has chosen), on their hometown street with locals
// from the same town strolling past, inside a store with its keeper behind the counter and a regular browsing, at home, or dancing a
// lesson.

export interface Sets {
  readonly gate: Gate;
  readonly home: Home;
  readonly stores: Stores;
  readonly town: Town;
}

// Puts the scene's wrestler somewhere with an act (and a spin that is not kept).
export type Place = (act: Act, x: number, z: number, turn?: number) => void;
// Puts a local (by their key in `localsOf`) somewhere with an act, facing `yaw`.
export type Local = (
  key: string,
  fighter: number,
  act: Act,
  x: number,
  z: number,
  yaw: number,
) => void;

export type Solo = Exclude<Scene3, { kind: "empty" | "entrance" | "match" }>;

const pickable = roster.filter((w) => w.fighter.tier !== "npc");

// The locals in a scene, each a key and a wrestler: three from the player's own hometown on its street; a keeper and a regular in a
// store.
export function localsOf(now: Solo): readonly (readonly [string, number])[] {
  if (now.kind === "town") {
    const home = homes[now.home];
    const neighbours = pickable.filter(
      (w) => w.fighter.home === home && w.fighter.index !== now.fighter,
    );
    return neighbours
      .slice(0, 3)
      .map(
        (w, at) =>
          [
            `local:town:${String(at)}:${String(w.fighter.index)}`,
            w.fighter.index,
          ] as const,
      );
  }
  if (now.kind !== "store") return [];
  return [0, 1].map((at) => {
    const index =
      pickable[(now.store * 37 + at * 101 + 11) % pickable.length]?.fighter
        .index ?? 0;
    return [
      `local:store:${String(now.store)}:${String(at)}:${String(index)}`,
      index,
    ] as const;
  });
}

function locals(now: Solo, local: Local, time: number): void {
  localsOf(now).forEach(([key, fighter], at) => {
    if (now.kind === "town") {
      const span = 26;
      const way = at % 2 === 0 ? 1 : -1;
      const x = (((time * (0.9 + at * 0.25) + at * 9) % span) - span / 2) * way;
      local(
        key,
        fighter,
        { gait: 1, pose: "stand" },
        x,
        -4.6 + at * 0.5,
        way > 0 ? Math.PI / 2 : -Math.PI / 2,
      );
    } else if (at === 0)
      local(
        key,
        fighter,
        { mix: (Math.sin(time * 1.3) + 1) / 2, next: "point", pose: "stand" },
        2.6,
        -3.3,
        0,
      );
    else {
      const swing = Math.cos(time * 0.35);
      local(
        key,
        fighter,
        { gait: Math.abs(swing) > 0.2 ? 1 : 0, pose: "stand" },
        Math.sin(time * 0.35) * 3,
        0.2,
        swing > 0 ? Math.PI / 2 : -Math.PI / 2,
      );
    }
  });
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
  locals(now, local, time);
  switch (now.kind) {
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
      const walk =
        now.opened < 0
          ? 1
          : Math.min(1, Math.max(0, (time - now.opened - 1.4) / 1.8));
      place(
        walk < 1 ? { gait: 1, pose: "stand" } : { pose: "flex" },
        0,
        -4.2 + walk * 4.7,
      );
      return {
        at: new Vector3(0, 5.6, -2.6),
        back: 16.6,
        kind: "wide",
        up: -3.4,
      };
    }
    case "town":
      sets.town.set(now.home);
      sets.town.update(time);
      place({ mix: breathe(1), next: "point", pose: "stand" }, 0, -1.5);
      return {
        at: new Vector3(0, 1.8, -2.5),
        back: 8.5,
        kind: "wide",
        up: 0.8,
      };
    case "store":
      sets.stores.set(now.store);
      sets.stores.update(time);
      place(
        { mix: breathe(0.6), next: "point", pose: "stand" },
        -1.2,
        1.6,
        0.3,
      );
      return { at: new Vector3(0, 1.6, -1), back: 8.4, kind: "wide", up: 0.9 };
    case "home":
      sets.home.set(now.tier);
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
