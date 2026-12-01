import type { Escalator } from "../rules/ador.ts";

// The note at the foot of the screen inside ADOR (`rules/ador.ts`): on an escalator, round the atrium, or up on the gallery. A draft
// for the owner.
export const adorNote = (floor: number, lane: Escalator | undefined): string =>
  lane !== undefined
    ? lane.up
      ? "On the escalator up: hold on, or walk to get there faster."
      : "On the escalator down to the atrium."
    : floor > 0
      ? "ADOR's gallery: eight more stores round the rail. The east escalator goes down."
      : "ADOR: walk into any store and talk at its counter. The west escalator goes up to the gallery.";
