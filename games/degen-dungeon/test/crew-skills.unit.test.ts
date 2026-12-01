import { describe, expect, it } from "vitest";

import { metersOf } from "../src/page/meters.ts";
import { skillLines } from "../src/page/skills.ts";
import { goalFor } from "../src/page/words.ts";
import { afterDay, freshProgress, nextRun, restore } from "../src/progress.ts";
import { questAt } from "../src/quest.ts";
import { degenRules } from "../src/rules/index.ts";
import {
  isMastered,
  masteredCount,
  masteryTick,
} from "../src/rules/mastery.ts";
import { spotNamed } from "../src/rules/places.ts";
import { beatOf, crewWanted } from "../src/rules/story.ts";
import type { Draft } from "../src/rules/types.ts";
import { started } from "./support/replay.ts";

describe("a beat that needs the right crewmate", () => {
  // Nib's second story day opens on finding someone who can tell real from fake: Lumen or Dip (the morning's scare at the terminal
  // already checked).
  const day = { ...started(3, 1, 4), fake: false };

  it("names who can help and points the way to the nearest of them", () => {
    expect(crewWanted(day)).toEqual([2, 8]);
    expect(goalFor(day)).toContain("Lumen or Dip can: ask them to join");
    const lumen = spotNamed("recruit-2");
    const dip = spotNamed("recruit-8");
    const target = questAt(day);
    expect([lumen, dip]).toContainEqual(target);
  });

  it("points at the beat itself once one of them has joined", () => {
    const joined = { ...day, crew: [8] };
    expect(crewWanted(joined)).toEqual([]);
    expect(goalFor(joined)).not.toContain("can: ask them");
    expect(questAt(joined)).toEqual(beatOf(joined)?.at);
  });
});

describe("the top skills", () => {
  it("are mastered for good from the first day, with Dash tickets from the second", () => {
    const first: Draft = { ...started(1, 7, 1), gigs: 3 };
    masteryTick(first);
    expect([first.mastered, first.tickets]).toEqual([1, 0]);
    expect(first.done).toContain("mastered-grinder");
    const second: Draft = { ...started(1, 7, 2), gigs: 3, mastered: 1 };
    masteryTick(second);
    expect([second.mastered, second.tickets]).toEqual([1, 1]);
  });

  it("are kept by the save, carried into the next story day, and counted there", () => {
    const first: Draft = { ...started(1, 7, 1), gigs: 3 };
    masteryTick(first);
    const kept = afterDay(freshProgress, first).progress;
    expect(kept.skills).toBe(1);
    expect(restore(kept).skills).toBe(1);
    expect(restore({ skills: 5_000 }).skills).toBe(0);
    expect(nextRun(kept).skills).toBe(1);
    const init = degenRules.init(4, { day: 2, hero: 7, skills: 1 });
    if (!init.ok) throw new Error(init.reason);
    const next = init.state;
    expect([isMastered(next, 0), isMastered(next, 1)]).toEqual([true, false]);
    expect(masteredCount(next)).toBe(1);
    expect(skillLines(next)[0]).toMatch(/^✓ .*\(3\/3\)$/u);
    expect(metersOf(next).find((meter) => meter.id === "skills")?.have).toBe(1);
    // A trip back starts fresh.
    expect(nextRun({ ...kept, machine: true }).skills).toBe(0);
    expect(degenRules.init(4, { day: 1, hero: 7, loop: 1, skills: 1 }).ok).toBe(
      false,
    );
    expect(degenRules.init(4, { day: 2, hero: 7, skills: 4_096 }).ok).toBe(
      false,
    );
  });
});
