import { daysLine } from "./app-spots.ts";
import { calmFrom, flowDays } from "./rules/road/flow.ts";
import { sparXp } from "./rules/road/spar.ts";
import type { RoadState } from "./rules/road/types.ts";
import type { Overlay } from "./ui/explore.ts";
import { statWords, townWords } from "./ui/town-words.ts";

// What the town says once something is over, as a banner: how a meditation went (calm or restless, and the days so far), how a spar
// went (won or a good one, and the experience it gave), and a new day after a night's sleep (the Flow streak kept or lost, or Flow
// State earned).

export interface News {
  // Note that a meditation is on, or a spar from `xp` experience.
  meditating(): void;
  sparring(xp: number): void;
  // Banners for whatever has finished since, on a walking screen of the Road.
  after(now: RoadState): void;
  reset(): void;
}

export function createNews(overlay: Overlay): News {
  let day = 1;
  let meditating = false;
  let sparFrom = -1;
  return {
    after(now) {
      if (meditating && now.drill !== null)
        overlay.banner(
          calmFrom(now.drill) ? townWords.calm : townWords.restless,
          daysLine(now),
          3,
        );
      meditating = false;
      if (sparFrom >= 0 && !now.sparring) {
        const gained = now.xp - sparFrom;
        overlay.banner(
          gained >= sparXp.won ? townWords.sparWon : townWords.sparLost,
          `+${String(gained)} ${statWords.xp}`,
          3,
        );
        sparFrom = -1;
      }
      if (now.day === day) return;
      day = now.day;
      if (now.flow === 1 && now.streak === flowDays)
        overlay.banner(townWords.flowEarned, townWords.flowLine, 6);
      else
        overlay.banner(
          `${townWords.day} ${String(now.day)}`,
          now.streak > 0
            ? `${String(now.streak)} ${townWords.streakKept}`
            : townWords.streakLost,
          3,
        );
    },
    meditating() {
      meditating = true;
    },
    reset() {
      day = 1;
      meditating = false;
      sparFrom = -1;
    },
    sparring(xp) {
      sparFrom = xp;
    },
  };
}
