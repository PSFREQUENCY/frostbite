import { rentFirst } from "../quest.ts";
import { rentOf } from "../rules/lofts.ts";
import { tillOf } from "../rules/business.ts";
import { spotNamed } from "../rules/places.ts";
import { questOf } from "../rules/story.ts";
import type { DayState } from "../rules/types.ts";
import { nudgeLines } from "../script/nudges.ts";
import { goalFor, questLine, weirdLine } from "./words.ts";

// What the hero says to themselves, out loud, to help the player along: the next step and only the next, said again if nothing comes of
// it. Money first, once there is enough of it: home to the laptop, the till, the landlord at the door; and then the day's story, a step
// at a time. The arrows, the map and the beacon point the same way (`quest.ts`). `id` names the step, so each is spoken as it comes.
export interface Nudge {
  readonly id: string;
  // `[act]` is where a key or a button goes (`speech.ts`).
  readonly said: string;
}
const by = (day: DayState, id: string, close: number): boolean => {
  const spot = spotNamed(`${id}-${String(day.hero)}`);
  return (
    spot !== undefined && Math.hypot(spot.x - day.x, spot.z - day.z) < close
  );
};

export function nudgeFor(day: DayState): Nudge {
  const fill = (line: string): string =>
    line
      .replace("{rent}", String(rentOf(day)))
      .replace("{till}", tillOf(day).toLocaleString("en-US"));
  const weird = weirdLine(day);
  if (weird !== null)
    return { id: `weird-${String(day.powerAt)}`, said: weird };
  if (rentFirst(day)) {
    if (day.pocket >= rentOf(day))
      return by(day, "landlord", 450)
        ? { id: "pay", said: nudgeLines.pay }
        : { id: "landlord", said: fill(nudgeLines.landlord) };
    return by(day, "till", 900)
      ? { id: "till", said: nudgeLines.till }
      : { id: "home", said: fill(nudgeLines.home) };
  }
  const line = goalFor(day);
  // The story's own steps, without their number.
  const quest = questLine(day);
  if (!line.endsWith(quest)) return { id: line.slice(0, 24), said: line };
  const id = questOf(day) ?? "home";
  const early =
    day.day === 1 && day.loop === 0 && id === "speech" && day.tick < 900;
  return { id, said: early ? fill(nudgeLines.first) : quest };
}
