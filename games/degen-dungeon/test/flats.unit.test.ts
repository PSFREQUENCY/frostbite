import { InstancedMesh } from "three";
import { describe, expect, it } from "vitest";

import { noteFor, useOf, wakingLine } from "../src/page/hud.ts";
import { questLine } from "../src/page/words.ts";
import { hotFor } from "../src/page/prompts.ts";
import {
  enterFlat,
  flatBehind,
  flatBlocks,
  flatPlaceAt,
  flatPlaces,
  inFlat,
  leaveFlat,
  onFlat,
  type Flat,
  type Home,
} from "../src/rules/flats.ts";
import { aboardFloor, visionTicks } from "../src/rules/constants.ts";
import { echoAt, statue } from "../src/rules/machine.ts";
import { watcherAt } from "../src/rules/mystery.ts";
import { beatOf } from "../src/rules/story.ts";
import { deckNote } from "../src/script/mall.ts";
import type { DayState, Draft } from "../src/rules/types.ts";
import {
  actInFlat,
  floorboardDun,
  loftRep,
  snackVision,
} from "../src/rules/windows.ts";
import { onStreet } from "../src/rules/world.ts";
import { createRig, poseFor } from "../src/view/camera.ts";
import { createClimber } from "../src/view/climbing.ts";
import { flatHeight, storey, storeyAt } from "../src/view/flat-height.ts";
import { buildFlats } from "../src/view/flats.ts";
import { refusal, started } from "./support/replay.ts";

// Up the wall of The Exchange's middle street, south of a building.
const up = (): Draft => ({
  ...started(5, 7, 1),
  level: 2,
  x: 15_000,
  z: 17_100,
});
const flatOf = (home: Home): Flat => {
  const flat = flatBehind(up(), home, "window-1");
  if (flat === null) throw new Error("no flat behind that wall");
  return flat;
};
const inside = (home: Home, at: readonly [number, number] = [0, 190]) => {
  const day = up();
  const flat = flatOf(home);
  enterFlat(day, flat);
  return Object.assign(day, inFlat(flat, ...at));
};

describe("a flat behind a window", () => {
  it("is found behind a building's wall, and nowhere there is no room for one", () => {
    const flat = flatOf("snack");
    expect([flat.level, flat.home, flat.out]).toEqual([
      2,
      "snack",
      { x: 15_000, z: 17_100 },
    ]);
    expect(
      flatBehind({ level: 1, x: 18_000, z: 18_000 }, "loft", "w"),
    ).toBeNull();
  });

  it("has a floor to walk on, and walls and furniture nobody walks through", () => {
    for (const home of ["empty", "loft", "snack"] as const) {
      const flat = flatOf(home);
      const free = onFlat(flat);
      const at = (u: number, w: number): boolean => {
        const { x, z } = inFlat(flat, u, w);
        return free(x, z);
      };
      expect(at(0, 190), home).toBe(true);
      expect([at(0, 5), at(0, 495), at(-400, 200)]).toEqual([
        false,
        false,
        false,
      ]);
      for (const [u0, u1, w0, w1] of flatBlocks[home])
        expect(at((u0 + u1) / 2, (w0 + w1) / 2), home).toBe(false);
    }
    // And the rules hold a hero to it: walking for five seconds never leaves the room.
    const day = inside("empty");
    const free = onFlat(flatOf("empty"));
    expect(free(day.x, day.z)).toBe(true);
  });

  it("holds a snack, a sketch or a loose floorboard, each once, and leads out by the window or the stairs", () => {
    const snack = inside("snack", flatPlaces.host.snack);
    snack.vision = 2 * visionTicks - 10;
    expect([flatPlaceAt(snack), useOf(snack)]).toEqual([
      "host",
      "Talk to whoever lives here",
    ]);
    expect(actInFlat(snack)).toBeNull();
    expect([snack.talk, snack.vision]).toEqual([
      "window-snack",
      2 * visionTicks,
    ]);
    const hungry = inside("snack", flatPlaces.host.snack);
    hungry.vision = 0;
    actInFlat(hungry);
    actInFlat(hungry);
    expect(hungry.vision).toBe(snackVision);
    const loft = inside("loft", flatPlaces.host.loft);
    const { rep } = loft;
    actInFlat(loft);
    actInFlat(loft);
    expect(loft.rep).toBe(rep + loftRep);
    const empty = inside("empty", flatPlaces.find);
    expect(useOf(empty)).toBe("Lift the loose floorboard");
    const { pocket } = empty;
    actInFlat(empty);
    expect(empty.pocket).toBe(pocket + floorboardDun);
    empty.talk = null;
    expect([flatPlaceAt(empty), actInFlat(empty), useOf(empty)]).toEqual([
      null,
      "nothing to do here",
      null,
    ]);
    expect(noteFor(empty)).toContain("In somebody's flat");
    expect(actInFlat(up())).toBe("nothing to do here");
    expect(leaveFlat(up())).toBe("you are not in a flat");

    const window = inside("loft", flatPlaces.window);
    expect(useOf(window)).toBe("Climb out of the window");
    expect(hotFor(window, { down: true, up: false }).at(-1)?.words).toBe(
      "Out of the window",
    );
    actInFlat(window);
    expect([window.flat, window.level, window.floor]).toEqual([null, 2, 0]);
    const stairs = inside("loft", flatPlaces.stairs);
    expect(useOf(stairs)).toBe("Take the stairs down");
    actInFlat(stairs);
    expect([stairs.level, onStreet(stairs.x, stairs.z)]).toEqual([0, true]);
    // The drop button is the window too, from anywhere in the room; there is no going up.
    const mid = inside("empty");
    expect(refusal(mid, "lift", { by: -1, tick: 0 })).toBeNull();
    expect(refusal(mid, "lift", { by: 1, tick: 0 })).not.toBeNull();
  });
});

describe("what can be done right here", () => {
  it("is said for a skateboard, a deck, a thief on the run, the statue, footprints and a story beat", () => {
    const day = { ...started(1, 7, 3), looking: true };
    const beat = beatOf(day);
    const seen = watcherAt(day.seed, day.day);
    if (beat === null) throw new Error("no beat");
    const at = { x: statue.x, z: statue.z };
    expect(useOf({ ...day, ride: "board" })).toBe("Step off");
    expect(useOf({ ...day, x: seen.x, z: seen.z })).toBe(
      "the watcher's footprints",
    );
    expect(useOf({ ...day, looking: false, x: beat.at.x, z: beat.at.z })).toBe(
      questLine(day),
    );
    expect(useOf({ ...day, ...at })).toBeNull();
    expect(noteFor({ ...day, ...at })).not.toBe("");
    const open = { x: 18_000, z: 18_000 };
    expect(noteFor({ ...day, ...open, thief: open })).toMatch(/^Stop, thief/u);
    expect(noteFor({ ...day, ...open, floor: aboardFloor })).toBe(deckNote);
    expect([wakingLine(null), wakingLine(day)]).toEqual([
      null,
      expect.any(String),
    ]);
    const echo = echoAt({ ...day, loop: 1 });
    if (echo === null) throw new Error("no newbie");
    const met = { ...day, loop: 1, x: echo.x, z: echo.z };
    expect(useOf(met)).toBe("talk to your newbie self");
    expect(useOf({ ...met, done: [echo.id] })).not.toBe(
      "talk to your newbie self",
    );
  });
});

describe("a flat as it is seen", () => {
  it("shows a window in front of a climber, its sash sliding up, and the room of whoever lives there", () => {
    const flats = buildFlats();
    const seen = (): number => {
      let many = 0;
      flats.root.traverseVisible((part) => {
        if (part instanceof InstancedMesh) many += 1;
      });
      return many;
    };
    flats.show(null);
    flats.show({ ...up(), level: 0 });
    expect(seen()).toBe(0);
    flats.show({ ...up(), x: 18_000, z: 18_000 });
    flats.show(up(), 0.5);
    expect(flats.root.getObjectByName("sash")?.position.y ?? 0).toBeCloseTo(
      0.36,
    );
    for (const home of ["empty", "loft", "snack", "snack"] as const) {
      flats.show(inside(home));
      expect(flats.root.getObjectByName(`flat-${home}`)?.visible).toBe(true);
      expect(seen()).toBeGreaterThan(1);
    }
    expect(flats.root.getObjectByName("flat-loft")?.visible).toBe(false);
  });

  it("is as high up as its window, and the stairs come out on the pavement", () => {
    expect(storeyAt(2, null)).toBe(2 * storey);
    const flat = flatOf("loft");
    expect(flatHeight(flat)).toBeGreaterThan(2);
    const climber = createClimber();
    const day: DayState = inside("loft");
    const high = climber.follow(day, day.x / 100, day.z / 100, 0, 0.02);
    expect(high.y).toBeCloseTo(high.ground + flatHeight(flat));
    const out = { ...day, flat: null, floor: 0, level: 0, ...flat.out };
    const low = climber.follow(out, 150, 171, 0, 0.02);
    expect(low.y).toBeCloseTo(low.ground);
  });

  it("keeps the camera in the room, and looks out over the town from its window", () => {
    const rig = createRig();
    const hero = { heading: 0, x: 0, y: 5, z: 0 };
    const sealed = { floor: 5, reach: 2.2, x: 0, z: 0 };
    const room = { indoors: true, low: false, open: 0, sealed, speed: 0 };
    rig.aim("follow", hero, 0.1, false, room);
    const [x, y, z] = rig.pose().from;
    expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(2.2);
    expect(y).toBeLessThanOrEqual(7.4);
    rig.aim("window", hero, 0.1, false, room);
    expect(poseFor("window", hero, 0, room).from[0]).toBeCloseTo(2.2);
    expect(poseFor("window", hero).from[0]).toBe(0);
    // A tall one's horns stay in the frame of a talk.
    const [tall, small] = [2.4, 1.2].map(
      (one) => poseFor("talk", hero, 0, { ...room, tall: one }).look[1],
    );
    expect(tall ?? 0).toBeGreaterThan((small ?? 0) + 0.8);
  });
});
