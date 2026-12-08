import { turnTo } from "./world/street.ts";
import { facing, north, type Walker } from "./world/walker.ts";

// Which way the camera looks while walking. In town it swings round behind the walker as they go (on a slower spring than their body,
// so a sharp turn shows them side on for a moment), so what is in front of them is in the picture; it jumps straight behind them when
// they step out of a door or off the metro. Indoors it looks north, into the room.

export interface Look {
  now(): number;
  follow(walker: Walker, dt: number): void;
  reset(): void;
}

export function createLook(): Look {
  let look = north;
  let was = "";
  let x = 0;
  let z = 0;
  return {
    follow(walker, dt) {
      const jumped = Math.hypot(walker.x - x, walker.z - z) > 8;
      x = walker.x;
      z = walker.z;
      if (walker.where !== "town") look = north;
      else if (was !== "town" || jumped) look = facing(walker.yaw);
      else if (walker.moving)
        look += turnTo(look, facing(walker.yaw)) * (1 - Math.exp(-dt * 1.8));
      was = walker.where;
    },
    now: () => look,
    reset() {
      look = north;
      was = "";
    },
  };
}
