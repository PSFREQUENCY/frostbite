import { Vector3 } from "three";

import { directions } from "../rules/constants.ts";
import { half } from "./space.ts";

// The wanderer walking freely in the scene. Where they stand is the view's alone (the rules know only which chunk they are in), so
// walking is smooth and costs no move; stepping over a chunk's edge asks the rules to travel that way, and the view moves the scene
// under them when the rules agree. Walls of the works push them aside.
export interface Obstacle {
  readonly r: number;
  readonly x: number;
  readonly z: number;
}

export interface Walker {
  // A direction to travel (0 north, clockwise to 7) once the wanderer has crossed their chunk's edge, or null.
  crossing(): number | null;
  readonly heading: () => number;
  // Moves the wanderer by whole chunks when the scene's centre moves (a travel the rules accepted).
  rebase(dx: number, dz: number): void;
  readonly position: Vector3;
  // Puts the wanderer somewhere, facing `heading`; inside the chunk if they were pushed back.
  set(x: number, z: number, heading?: number): void;
  readonly speed: () => number;
  // `push` is where the hands ask to go (a direction in the scene, its length how hard, 0 to 1).
  update(
    dt: number,
    push: { readonly x: number; readonly z: number },
    run: boolean,
    ground: (x: number, z: number) => number,
    obstacles: readonly Obstacle[],
  ): void;
  walkTo(target: Vector3 | null, stopShort?: number): void;
  walking(): boolean;
}

const wrap = (angle: number): number =>
  Math.atan2(Math.sin(angle), Math.cos(angle));

export function createWalker(): Walker {
  const position = new Vector3(0, 0, 6);
  let heading = Math.PI;
  let speed = 0;
  let target: Vector3 | null = null;
  let short = 0.2;
  return {
    crossing() {
      const dx = position.x > half ? 1 : position.x < -half ? -1 : 0;
      const dz = position.z > half ? 1 : position.z < -half ? -1 : 0;
      if (dx === 0 && dz === 0) return null;
      const dir = directions.findIndex(([x, y]) => x === dx && y === dz);
      return dir >= 0 ? dir : null;
    },
    heading: () => heading,
    position,
    rebase(dx, dz) {
      position.x -= dx;
      position.z -= dz;
      if (target !== null) target = null;
    },
    set(x, z, turn) {
      position.x = Math.max(-half + 0.5, Math.min(half - 0.5, x));
      position.z = Math.max(-half + 0.5, Math.min(half - 0.5, z));
      if (turn !== undefined) heading = turn;
      target = null;
      speed = 0;
    },
    speed: () => speed,
    update(dt, push, run, ground, obstacles) {
      let wx = push.x;
      let wz = push.z;
      if (Math.hypot(wx, wz) > 0.1) target = null;
      else if (target !== null) {
        const tx = target.x - position.x;
        const tz = target.z - position.z;
        const away = Math.hypot(tx, tz);
        if (away <= short) target = null;
        else {
          wx = tx / away;
          wz = tz / away;
          if (away < 1) {
            wx *= away;
            wz *= away;
          }
        }
      }
      const strength = Math.min(1, Math.hypot(wx, wz));
      const top = run ? 4.2 : 1.7;
      speed += (strength * top - speed) * (1 - Math.exp(-dt * 6));
      if (strength > 0.05) {
        const want = Math.atan2(wx, wz);
        const turn = wrap(want - heading);
        heading = wrap(
          heading + Math.sign(turn) * Math.min(Math.abs(turn), dt * 9),
        );
      }
      position.x += Math.sin(heading) * speed * dt;
      position.z += Math.cos(heading) * speed * dt;
      for (const wall of obstacles) {
        const ox = position.x - wall.x;
        const oz = position.z - wall.z;
        const apart = Math.hypot(ox, oz);
        const least = wall.r + 0.35;
        if (apart < least && apart > 1e-6) {
          position.x = wall.x + (ox / apart) * least;
          position.z = wall.z + (oz / apart) * least;
        }
      }
      position.y = ground(position.x, position.z);
    },
    walkTo(next, stopShort = 0.2) {
      target = next === null ? null : next.clone();
      short = stopShort;
    },
    walking: () => target !== null,
  };
}
