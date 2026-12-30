import { concertSites } from "../rules/concert.ts";
import { dashArch, dashDesk, quizStage } from "../rules/course.ts";
import { openTo, spotNamed } from "../rules/places.ts";
import type { DayState } from "../rules/types.ts";
import { metres } from "./city.ts";

// Where Miss Mirinda is (metres), and which talks are hers: under one side of her arch, behind her desk while a run is on (until its
// question is answered), or come up to a hero with a ticket; and dancing at The Long Game.
interface Place {
  readonly x: number;
  readonly z: number;
}
const dashTalks = new Set(["dash-done", "dash-out", "dash-won", "zuri"]);
export const hosting = (talk: string | null): boolean =>
  talk !== null && (dashTalks.has(talk) || talk.startsWith("quiz-"));

// How far past the gate her desk stands (metres), so whoever comes to it is in front of it.
export const deskOff = 1.15;
const arch = spotNamed("dash");
export function hostAt(day: DayState): Place | null {
  if (day.zuri !== null)
    return { x: metres(day.zuri.x) + 1.2, z: metres(day.zuri.z) + 0.5 };
  if (day.dash > 0 && day.dash <= quizStage)
    return { x: metres(dashDesk.x) + deskOff + 0.95, z: metres(dashDesk.z) };
  return arch !== undefined && openTo(arch, day)
    ? { x: metres(dashArch.x) + 0.6, z: metres(dashArch.z) - 2.2 }
    : null;
}

const floor = concertSites.find(({ id }) => id === "partner");
export const dancingAt: Place = {
  x: metres(floor?.x ?? 0),
  z: metres(floor?.z ?? 0) - 1,
};
export const dancing = (talk: string | null): boolean =>
  talk?.startsWith("partner") === true;

// Where she is, if it is she the hero is talking to and she is there to be seen.
const together = 8;
export function hostTalking(day: DayState): Place | null {
  const at = hosting(day.talk)
    ? hostAt(day)
    : dancing(day.talk)
      ? dancingAt
      : null;
  return at !== null &&
    Math.hypot(at.x - metres(day.x), at.z - metres(day.z)) < together
    ? at
    : null;
}
