import type { DayState } from "./rules/types.ts";

// How long the player has done nothing (seconds): walked nowhere, answered nothing, changed nothing. The help comes after nine
// (`page/deck.ts`, `view/arrows.ts`), and goes with the first step.
export const patience = 9;
export interface Idle {
  step(day: DayState | null, dt: number): number;
}
export function createIdle(): Idle {
  let idle = 0;
  let last = "";
  return {
    step(day, dt) {
      if (day === null || day.ended) return (idle = 0);
      const now = [
        day.x,
        day.z,
        day.dir,
        day.level,
        day.gait,
        day.talk,
        day.looking,
        day.done.length,
        day.ride,
      ].join();
      // Being carried, or asked something, is not being lost.
      const busy =
        day.talk !== null || day.line !== null || day.elevator !== null;
      idle = now === last && !busy ? idle + dt : 0;
      last = now;
      return idle;
    },
  };
}
