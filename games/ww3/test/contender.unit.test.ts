// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { createCallOut, walkScene } from "../src/app-contender.ts";
import { goalsFor } from "../src/app-goals.ts";
import { idOf } from "../src/rules/fighters.ts";
import {
  accept,
  acceptChallenge,
  calledOut,
  mainEventOn,
  ratingNeeded,
  ratingOf,
  ticketCap,
  ticketsFor,
} from "../src/rules/road/contender.ts";
import { catWalk } from "../src/rules/road/flags.ts";
import { roadRules } from "../src/rules/road/index.ts";
import { choose, startRoad } from "../src/rules/road/road.ts";
import { reason, shopping, enterShop } from "../src/rules/road/shop.ts";
import { phase, type RoadState } from "../src/rules/road/types.ts";
import { contenderWords, ratingLine } from "../src/ui/contender.ts";
import { createOverlay } from "../src/ui/explore.ts";
import { frontOf } from "../src/world/town-map.ts";
import { createWalker } from "../src/world/walker.ts";

// The main event, earned: off from week five until the player's power and badges make them a contender, then the top contender's call
// out, accepted for the ticket sales, and the town papered with it; and the quest box's goals while they work toward it.

const atWeekFive = (): RoadState => {
  const road = startRoad(4);
  expect(choose(road, idOf("freddy-frost"))).toBeNull();
  road.week = 5;
  road.phase = phase.story;
  return road;
};
const ready = (road: RoadState): RoadState => {
  road.xp = 1_350;
  road.practice = ratingNeeded;
  return road;
};

describe("the main event, earned", () => {
  it("is not the question before week five, and is off after it until the fight is made", () => {
    const road = atWeekFive();
    road.week = 3;
    expect(mainEventOn(road)).toBe(true);
    expect(calledOut(ready(road))).toBe(false);
    road.week = 5;
    road.xp = 0;
    road.practice = 0;
    expect(ratingOf(road)).toBeLessThan(ratingNeeded);
    expect(mainEventOn(road)).toBe(false);
    expect(choose(road, 0)).toMatch(/no main event yet/);
    expect(choose(road, acceptChallenge)).toMatch(/not called you out/);
    expect(choose(road, enterShop)).toBeNull();
    expect(choose(road, shopping.leave)).toBeNull();
    expect(road.phase).toBe(phase.story);
  });

  it("is made once the top contender calls the player out and they accept: the tickets sell, and the main event is on", () => {
    const road = ready(atWeekFive());
    expect(calledOut(road)).toBe(true);
    const dun = road.dun;
    const sold = ticketsFor(road);
    expect(choose(road, acceptChallenge)).toBeNull();
    expect(road.contender).toBe(1);
    expect(road.tickets).toBe(sold);
    expect(road.dun).toBe(dun + sold);
    expect(road.ledger.slice(-2)).toEqual([reason.tickets, sold]);
    expect(calledOut(road)).toBe(false);
    expect(accept(road)).not.toBeNull();
    expect(choose(road, 0)).toBeNull();
    expect(road.phase).toBe(phase.picks);
  });

  it("sells no more tickets than the cap, however big the name", () => {
    const road = ready(atWeekFive());
    road.clout = 1_000_000;
    expect(ticketsFor(road)).toBe(ticketCap);
  });

  it("counts CAT WALK as a badge and a milestone once a walkout has the style", () => {
    const road = ready(atWeekFive());
    const before = ratingOf(road);
    road.catwalk = 500;
    expect(ratingOf(road)).toBe(before + 2);
    expect(roadRules.earned(road)).toContain(catWalk);
    road.catwalk = 499;
    expect(roadRules.earned(road)).not.toContain(catWalk);
  });
});

describe("the call-out, on the walking screens", () => {
  it("comes up once a day when the player is a contender; accepting makes the fight and says so; not yet puts it off", () => {
    const overlay = createOverlay(
      () => undefined,
      () => undefined,
      () => undefined,
    );
    document.body.replaceChildren(overlay.root);
    const chosen: number[] = [];
    const road = ready(atWeekFive());
    const callOut = createCallOut(overlay, (choice) => {
      chosen.push(choice);
      return choose(road, choice) === null;
    });
    callOut.frame(road);
    expect(overlay.open()).toBe(true);
    expect(overlay.root.textContent).toContain(contenderWords.calledOut);
    // Not yet: the card goes, and does not come back the same day.
    [...overlay.root.querySelectorAll("button")]
      .find((button) => button.textContent === contenderWords.later)
      ?.click();
    expect(overlay.open()).toBe(false);
    callOut.frame(road);
    expect(overlay.open()).toBe(false);
    // The next day it is back, and accepting makes the fight.
    road.day += 1;
    callOut.frame(road);
    [...overlay.root.querySelectorAll("button")]
      .find((button) => button.textContent === contenderWords.accept)
      ?.click();
    expect(chosen).toEqual([acceptChallenge]);
    expect(road.contender).toBe(1);
    expect(overlay.root.textContent).toContain(contenderWords.made);
    callOut.reset();
    callOut.frame(road);
    expect(overlay.open()).toBe(false);
    expect(ratingLine(road)).toContain(contenderWords.rating);
  });

  it("puts the walker's place on screen: a store, home, the Underground, or the town with the posters once the fight is made", () => {
    const road = ready(atWeekFive());
    const walker = createWalker();
    const stroll = { look: 0, moving: false, x: 0, yaw: 0, z: 0 };
    for (const where of ["store", "home", "under", "town"] as const) {
      walker.where = where;
      expect(walkScene(road, walker, stroll, 0, []).kind).toBe(where);
    }
    expect(walkScene(road, walker, stroll, 0, [])).not.toHaveProperty("fight");
    road.contender = 1;
    expect(walkScene(road, walker, stroll, 0, [])).toHaveProperty("fight");
  });

  it("points the quest box at the outdoor rings, the trail and home while the player works toward the main event", () => {
    const road = atWeekFive();
    const home = 0;
    const main = (): number[] =>
      goalsFor(road, home)
        .filter((goal) => goal.main)
        .map((goal) => goal.at);
    expect(main()).toEqual([frontOf("park", 1), frontOf("trail", 0)]);
    road.sparred = road.day;
    road.climbed = road.day;
    expect(main()).toEqual([frontOf("home", home)]);
    road.contender = 1;
    expect(main()).toEqual([frontOf("shuttle", 0)]);
    road.week = 2;
    expect(main()).toHaveLength(4);
  });
});
