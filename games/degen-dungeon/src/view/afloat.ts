import { swimming } from "../rules/swim.ts";
import { flies, type DayState } from "../rules/types.ts";
import type { Shown } from "./climbing.ts";
import { surface, swimmer } from "./ground/sea.ts";
import { caveSolids } from "./cave-shell.ts";
import { createAround, solids } from "./pavement.ts";

// Where the hero's feet are shown: round whatever stands in the street (`pavement.ts`), and in the water let down from the quay's edge onto the sea's surface and helped back up at it, never put there at once; and the
// sea told where they are, for its rings and spray.
export interface Afloat {
  // Where to show them for where they are (`ground` is how high it is there), and whether they are swimming.
  at(
    day: DayState,
    held: Pick<Shown, "ground" | "hold" | "x" | "y" | "z">,
    dt: number,
  ): {
    readonly wet: boolean;
    readonly x: number;
    readonly y: number;
    readonly z: number;
  };
}
export function createAfloat(): Afloat {
  const around = createAround([...solids, ...caveSolids]);
  let down = 0;
  return {
    at(day, held, dt) {
      const wet = swimming(day);
      const { y } = held;
      const [x, z] =
        !wet && held.hold === null && y - held.ground < 0.5 && !flies(day.ride)
          ? around.at(held.x, held.z, day.ride === "foot" ? 0.3 : 0.8, dt)
          : [held.x, held.z];
      const want = wet ? 1 : 0;
      const step = dt * 3.2;
      down += Math.max(-step, Math.min(step, want - down));
      if (Math.abs(want - down) < 0.001) down = want;
      const spray = wet ? (day.dir >= 0 ? 1 : 0.35) : 0;
      const was = swimmer.value;
      swimmer.value = {
        x,
        y: z,
        z: was.z + (spray - was.z) * Math.min(1, dt * 5),
      };
      return { wet, x, z, y: y + (surface - y) * (wet ? down : down * 0.7) };
    },
  };
}
