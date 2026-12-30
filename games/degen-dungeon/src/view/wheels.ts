import type { Group } from "three";

import { between } from "../rules/skate-park.ts";
import type { DayState } from "../rules/types.ts";
import { heightOf } from "./actor.ts";
import type { Subject } from "./camera.ts";
import type { Rides } from "./rides.ts";
import { createRiding, type Riding } from "./riding.ts";
import { createSkating, type Skate } from "./skating.ts";
import type { Town } from "./town.ts";
import { buildTrickWords } from "./trick-words.ts";

// Whatever is under the hero: a ride with a door or bars (`riding.ts`), or a board, which has a mind of its own (`skating.ts`) and the
// names of its tricks over the rider's head.
export interface Wheels extends Riding {
  jump(): void;
  // Before the cast is placed: how whoever is on a board stands on it, or null.
  skate(
    state: DayState,
    at: Subject,
    seconds: number,
    dt: number,
  ): Skate | null;
  // Where the camera should look for them: up with them as they go up; and between two walls it keeps to one way, up the
  // map, for they turn round at every wall.
  seen(at: Subject): Subject;
}

export function createWheels(rides: Rides, town: Town, root: Group): Wheels {
  const riding = createRiding(rides, town);
  const skating = createSkating();
  const names = buildTrickWords();
  root.add(names.sprite);
  let now: Skate | null = null;
  return {
    ...riding,
    jump: () => {
      skating.jump();
    },
    seen(at) {
      if (now === null) return at;
      const [x, z] = [at.x * 100, at.z * 100];
      const heading = between(x, z) ? -Math.PI / 2 : at.heading;
      return {
        ...at,
        heading,
        y: at.y + Math.min(2.6, now.air * 0.7),
      };
    },
    show(state, at, seconds) {
      riding.show(state, at, seconds);
      if (now !== null) rides.tip(now.board.at, now.board.turn);
      const over =
        now === null
          ? null
          : now.rider.at
              .clone()
              .addScaledVector(now.rider.up, heightOf(state.hero));
      names.show(now?.trick ?? null, over, seconds);
    },
    skate(state, at, seconds, dt) {
      now = skating.ride(state, at, heightOf(state.hero), seconds, dt);
      return now;
    },
  };
}
