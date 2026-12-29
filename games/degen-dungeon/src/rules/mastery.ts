import { skills } from "./milestones.ts";
import type { DayState, Draft } from "./types.ts";

// Mastering a skill (one of the ten top skills, `milestones.ts`) is for good: the save keeps it from day to day (`mastered`, one bit a
// skill), and the backpack and the Skills meter count every skill mastered so far. Each is noted in the day as `mastered-` and the
// skill's id when it is earned, which the page cheers. From the second day on, the Dash's own days, earning one again also brings a Degen
// Dash ticket from whoever taught it: the courier desk for a grinder's third gig, the park keeper for grass touched, and so on
// (`script/dash.ts`), once a skill a day; a hero holds at most `mostTickets`.
export const mostTickets = 3;

// Whether a top skill (by its place in `skills`) is mastered: on an earlier day or today.
export const isMastered = (
  day: Pick<DayState, "done" | "mastered">,
  index: number,
): boolean =>
  (day.mastered & (1 << index)) !== 0 ||
  day.done.includes(`mastered-${skills[index]?.[0] ?? ""}`);

// How many of the top skills are mastered so far.
export const masteredCount = (
  day: Pick<DayState, "done" | "mastered">,
): number => skills.filter((_, index) => isMastered(day, index)).length;

export function masteryTick(day: Draft): void {
  if (day.loop > 0) return;
  skills.forEach(([id, earned], index) => {
    const key = `mastered-${id}`;
    if (day.done.includes(key) || !earned(day)) return;
    day.done = [...day.done, key];
    day.mastered |= 1 << index;
    if (day.day >= 2) day.tickets = Math.min(mostTickets, day.tickets + 1);
  });
}
