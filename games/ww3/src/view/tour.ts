import { Vector3 } from "three";

import { districtAt } from "../world/town-map.ts";
import type { Shot } from "./camera.ts";

// Walking into a district, the camera takes a turn round its court to show its venues: out to the south of the court, round from the
// south-west to the south-east, looking up at the fronts on the north side, then back down behind the player.

const lasts = 4.5;
let seen: string | null = null;
let from = -99;
let court: { readonly x: number; readonly z: number } | null = null;

export function tourOf(x: number, z: number, time: number): Shot | null {
  const here = districtAt(x, z);
  if (here !== null && here.name !== seen) {
    // The first district of a visit is where the player starts: no turn round it.
    if (seen !== null) {
      from = time;
      court = here;
    }
    seen = here.name;
  }
  const t = (time - from) / lasts;
  if (court === null || t < 0 || t >= 1) return null;
  const turn = Math.PI / 2 + 0.95 - t * 1.9;
  return {
    from: new Vector3(
      court.x + Math.cos(turn) * 24,
      9 - Math.sin(t * Math.PI) * 2,
      court.z + Math.sin(turn) * 24,
    ),
    kind: "fly",
    look: new Vector3(court.x, 4, court.z - 5),
    rate: 2.6,
  };
}

// Forgets the districts seen, for a new Road.
export function resetTour(): void {
  seen = null;
  from = -99;
  court = null;
}
