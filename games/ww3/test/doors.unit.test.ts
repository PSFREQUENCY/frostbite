// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { enterFront, type Doors } from "../src/app-doors.ts";
import { createNews, questOf, weekBanner } from "../src/app-news.ts";
import { idOf } from "../src/rules/fighters.ts";
import { climb } from "../src/rules/road/climb.ts";
import { choose, startRoad } from "../src/rules/road/road.ts";
import { phase, type RoadState } from "../src/rules/road/types.ts";
import { createOverlay, metroCard } from "../src/ui/explore.ts";
import { foldable } from "../src/ui/fold.ts";
import { townWords } from "../src/ui/town-words.ts";
import { turnTo } from "../src/world/street.ts";
import { courts, frontOf } from "../src/world/town-map.ts";
import { createWalker } from "../src/world/walker.ts";

// The WAGMI trail and the stairs down to the Underground as doors: the trail starts the day's climb (and only that), the stairs take
// the player down to the platform; and the banners after a climb, made or out of time, with the outdoor rings suggested next.

const onTheStreet = (): RoadState => {
  const road = startRoad(8);
  expect(choose(road, idOf("freddy-frost"))).toBeNull();
  return road;
};

function doorsFor(road: RoadState, climbed: number[]): Doors {
  return {
    banner: () => undefined,
    choose: (choice) => choose(road, choice) === null,
    climbing: (summit) => climbed.push(summit),
    pending: () => undefined,
    phaseNow: () => road.phase,
    sparring: () => undefined,
    store: () => undefined,
    walker: createWalker(),
  };
}

describe("the trail and the stairs down", () => {
  it("starts the day's climb at the trailhead, once, and takes the stairs down to the Underground", () => {
    const road = onTheStreet();
    const climbed: number[] = [];
    const doors = doorsFor(road, climbed);
    enterFront(doors, road, frontOf("trail", 0));
    expect(road.phase).toBe(phase.climb);
    expect(climbed).toEqual([0]);
    road.phase = phase.story;
    enterFront(doors, road, frontOf("trail", 0));
    expect(climbed).toEqual([0]);
    enterFront(doors, road, frontOf("metro", 0));
    expect(doors.walker.where).toBe("under");
    expect(turnTo(0, Math.PI * 1.5)).toBeCloseTo(-Math.PI / 2);
    expect(turnTo(0, -Math.PI * 1.5)).toBeCloseTo(Math.PI / 2);
  });

  it("says how a climb went, made or out of time, and suggests the outdoor rings after", () => {
    const overlay = createOverlay(
      () => undefined,
      () => undefined,
      () => undefined,
    );
    document.body.replaceChildren(overlay.root);
    let done = 0;
    const news = createNews(overlay, () => {
      done += 1;
    });
    const road = onTheStreet();
    expect(choose(road, climb)).toBeNull();
    news.climbing(0);
    road.summit = 1;
    road.phase = phase.story;
    news.after(road);
    expect(overlay.root.textContent).toContain(townWords.climbMade);
    expect(done).toBe(1);
    news.climbing(1);
    news.after(road);
    expect(overlay.root.textContent).toContain(townWords.climbMissed);
    expect(done).toBe(2);
    news.after(road);
    expect(done).toBe(2);
  });
});

describe("the panels and cards of the town", () => {
  it("folds a panel away by its title and opens it again", () => {
    const panel = document.createElement("aside");
    const title = foldable(panel, "LIVE");
    title.click();
    expect(panel.classList.contains("folded")).toBe(true);
    expect(title.getAttribute("aria-expanded")).toBe("false");
    title.click();
    expect(panel.classList.contains("folded")).toBe(false);
  });

  it("rides the metro to any district, or stays on the platform", () => {
    const rides: number[] = [];
    let stayed = 0;
    const card = metroCard(
      (court) => rides.push(court),
      () => {
        stayed += 1;
      },
    );
    const buttons = [...card.querySelectorAll("button")];
    expect(buttons).toHaveLength(courts.length + 1);
    buttons[2]?.click();
    buttons.at(-1)?.click();
    expect(rides).toEqual([2]);
    expect(stayed).toBe(1);
  });

  it("fills the quest box for the week as it stands: training, the gyms, the inspection and the main event", () => {
    const overlay = createOverlay(
      () => undefined,
      () => undefined,
      () => undefined,
    );
    const road = onTheStreet();
    const seen = new Set<string>();
    for (const [week, now] of [
      [1, phase.story],
      [1, phase.gym],
      [4, phase.story],
      [5, phase.story],
    ] as const) {
      road.week = week;
      road.phase = now;
      road.contender = week === 5 ? 1 : 0;
      questOf(overlay, road);
      weekBanner(overlay, road);
      seen.add(overlay.root.textContent);
    }
    expect(seen.size).toBe(4);
  });
});
