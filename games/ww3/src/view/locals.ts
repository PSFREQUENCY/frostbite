import { roster } from "../roster/index.ts";
import { homes } from "../rules/fighter-types.ts";
import { neighbourSpots } from "../world/street.ts";
import type { Act } from "./body/animate.ts";
import { danceAt } from "./dances.ts";
import type { Scene3 } from "./scene3.ts";

// The locals in the scenes away from the matches: three neighbours from the player's own hometown standing about in town (who turn to
// face the player and wave when they come near), in a store its keeper behind the counter and a regular browsing, and in the Dance
// Studio the teacher dancing each step alongside the player.

export type Solo = Exclude<Scene3, { kind: "empty" | "entrance" | "match" }>;

// Puts a local (by their key in `localsOf`) somewhere with an act, facing `yaw`.
export type Local = (
  key: string,
  fighter: number,
  act: Act,
  x: number,
  z: number,
  yaw: number,
) => void;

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
      .slice(0, neighbourSpots.length)
      .map(
        (w, at) =>
          [
            `local:town:${String(at)}:${String(w.fighter.index)}`,
            w.fighter.index,
          ] as const,
      );
  }
  if (now.kind === "studio") {
    // Each dance has its own teacher.
    const teacher = pickable.filter((w) => w.fighter.index !== now.fighter)[
      (now.dance * 53 + 17) % (pickable.length - 1)
    ];
    const index = teacher?.fighter.index ?? 0;
    return [[`local:studio:${String(index)}`, index]];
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

// How near the player comes before a neighbour turns to them.
const noticeAt = 3.2;

export function placeLocals(now: Solo, local: Local, time: number): void {
  localsOf(now).forEach(([key, fighter], at) => {
    if (now.kind === "studio") {
      const step = danceAt(now.dance, time - now.started);
      local(key, fighter, step.act, step.shift + 1.3, -0.9, 0);
    } else if (now.kind === "town") {
      const [x, z] = neighbourSpots[at] ?? [0, -4.4];
      const walker = now.walker;
      const near =
        walker !== undefined &&
        Math.hypot(walker.x - x, walker.z - z) < noticeAt;
      const breathe = (Math.sin(time * (1.1 + at * 0.3) + at) + 1) / 2;
      local(
        key,
        fighter,
        near
          ? { mix: breathe, next: "danceWaveA", pose: "stand" }
          : {
              mix: breathe * 0.6,
              next: at === 1 ? "point" : "flex",
              pose: "stand",
            },
        x,
        z,
        near
          ? Math.atan2(walker.x - x, walker.z - z)
          : Math.atan2(-x, -z) + 0.5 - at * 0.5,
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
