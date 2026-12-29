// @vitest-environment jsdom
import { Group, Scene } from "three";
import { describe, expect, it } from "vitest";

import { createClips, nextFor, sceneFor } from "../src/page/clips.ts";
import { flatBehind } from "../src/rules/flats.ts";
import { beatOf } from "../src/rules/story.ts";
import type { DayState } from "../src/rules/types.ts";
import { sceneNames, sceneWords, shotAt } from "../src/script/scenes.ts";
import { moves } from "../src/view/scene-moves.ts";
import { hush, sashAt, scenePose, staged } from "../src/view/scenes.ts";
import { started } from "./support/replay.ts";

const day = started(1, 7, 1);
const hero = { heading: 0.4, x: 150, y: 0, z: 171 };
const flat = flatBehind({ level: 2, x: 15_000, z: 17_100 }, "loft", "w");
if (flat === null) throw new Error("no flat");

describe("the scenes of the story", () => {
  it("begin and end every quest", () => {
    const from = (
      after: Partial<DayState>,
      before: Partial<DayState> = {},
    ): string | undefined =>
      sceneFor({ ...day, ...before }, { ...day, ...before, ...after })?.kind;
    const changes: readonly (readonly [
      string | undefined,
      Partial<DayState>,
      Partial<DayState>?,
    ])[] = [
      ["beach", { cause: "beach", ended: true }],
      ["sleep", { cause: "home", ended: true }],
      [undefined, { cause: "vested", ended: true }],
      ["speech", { talk: "speech" }],
      ["speech-done", { done: ["speech"] }],
      ["snatch", { done: ["snatch"] }],
      ["purse-caught", { done: ["purse-caught"] }],
      ["purse-returned", { done: ["purse-returned"] }],
      ["wallet-found", { done: ["wallet-found"] }],
      ["wallet-returned", { done: ["wallet-returned"] }],
      ["dash-over", { done: ["dash-finished"] }],
      [undefined, {}, { done: ["speech"] }],
      ["climb-in", { flat }],
      ["tunnel", { gate: 1 }],
      ["beat", { beat: 2 }, { beat: 1 }],
      ["paper", { paper: 1 }],
      ["gig-done", { gigs: 1 }],
      ["gig-on", { parcel: "faucet" }],
      ["ride-on", { line: { from: 0, to: 1, until: 9 } as never }],
      ["ride-done", { rides: 1 }],
      ["trade", { firstBuy: 9 }, { firstBuy: -1 }],
      ["dash-off", { dash: 1 }],
      ["joined", { crew: [2] }],
      [undefined, {}],
    ];
    for (const [kind, after, before] of changes)
      expect(from(after, before), kind ?? "nothing").toBe(kind);
    expect(sceneFor(day, { ...day, crew: [...day.crew, 2] })?.title).toMatch(
      / JOINS YOU$/u,
    );
  });

  it("tell the quest's own words under a shot with none of its own, one after another", () => {
    document.body.innerHTML =
      '<div id="clip" hidden><p id="clip-title"></p><p id="clip-line"></p></div>';
    const clips = createClips();
    const line = (): string =>
      document.getElementById("clip-line")?.textContent ?? "";
    const before = {
      ...started(1, 7, 3),
      done: ["rent-paid"],
      x: 1_000,
      z: 1_000,
    };
    clips.watch(before, { ...before, beat: 1 });
    expect(line()).not.toBe("");
    clips.step(3);
    expect(line()).toBe("It is done, and you both know it.");
    // Then the way to the next one, unless it is right here.
    clips.skip();
    expect(clips.current()?.kind).toBe("next");
    clips.step(9);
    expect(clips.playing()).toBe(false);
    const { at } = beatOf({ ...before, beat: 1 }) ?? { at: before };
    clips.watch(
      { ...before, x: at.x, z: at.z },
      { ...before, beat: 1, x: at.x, z: at.z },
    );
    clips.skip();
    expect(clips.playing()).toBe(false);
    // Quests can change with nothing done: only the way is shown.
    clips.watch(before, { ...before, day: 2 });
    expect(clips.current()?.kind).toBe("next");
    clips.reset();
  });

  it("show where the next quest is, when it is new and too far off to see", () => {
    const later = { ...day, done: ["speech"] };
    expect(nextFor(day, day)).toBeNull();
    expect(nextFor(day, { ...later, ended: true })).toBeNull();
    const shown = nextFor(day, { ...later, x: 1_000, z: 1_000 });
    expect(shown?.kind).toBe("next");
    expect(shown?.line).not.toBe("");
  });

  it("have a camera for every shot, and a way through every one of them", () => {
    for (const name of sceneNames) {
      const { shots } = sceneWords[name];
      expect(moves[name], name).toHaveLength(shots.length);
      const state = {
        ...day,
        beat: 1,
        done: ["speech", "snatch"],
        flat: name === "climb-in" ? flat : null,
        thief: { x: 21_600, z: 17_500 },
      };
      for (let k = 0; k <= 20; k += 1) {
        const now = staged(state, name, k / 20);
        for (const one of [now, { ...now, thief: null }]) {
          const {
            pose: { fov, from, look },
          } = scenePose(one, hero, name, k / 20);
          expect(fov, name).toBeGreaterThan(20);
          for (const part of [...from, ...look])
            expect(Number.isFinite(part), name).toBe(true);
        }
      }
    }
    expect(shotAt("next", 2)).toEqual({ index: 0, part: 1 });
  });

  it("put everyone where the story has them: the thief on the run, the climber on the wall and then in the room", () => {
    const state = { ...day, facing: 0, flat, thief: { x: 21_600, z: 17_500 } };
    expect(staged(state, "snatch", 0).thief).toBeNull();
    const [early, late] = [0.6, 0.75].map(
      (part) => staged(state, "snatch", part).thief?.x ?? 0,
    );
    expect(late ?? 0).toBeGreaterThan(early ?? 0);
    expect(staged(state, "climb-in", 0.1)).toMatchObject({
      flat: null,
      level: 2,
    });
    expect(staged(state, "climb-in", 0.7).flat).toBe(flat);
    for (const [east, south] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ] as const)
      expect(
        staged({ ...state, flat: { ...flat, east, south } }, "climb-in", 0.7)
          .dir,
      ).toBe(east > 0 ? 0 : south > 0 ? 4 : east < 0 ? 8 : 12);
    expect(staged({ ...state, flat: null }, "climb-in", 0.5).flat).toBeNull();
    const caught = [0, 0.4, 0.99].map(
      (part) => staged(state, "purse-caught", part).thief?.x ?? 0,
    );
    expect(caught[2] ?? 0).toBeGreaterThan(caught[1] ?? 0);
    expect(
      staged({ ...state, done: ["speech"] }, "speech-done", 0).done,
    ).toEqual([]);
    expect([sashAt(0), sashAt(0.9)]).toEqual([0, 1]);
  });

  it("hush what is only for playing: arrows, bubbles and the beacon", () => {
    const scene = new Scene();
    const named = (name: string): Group => {
      const one = new Group();
      one.name = name;
      return one;
    };
    const town = new Group();
    const [arrows, bubbles, beacon] = ["way-arrows", "bubbles", "beacon"].map(
      named,
    );
    if (!arrows || !bubbles || !beacon) throw new Error("nothing to hush");
    scene.add(arrows, town);
    town.add(bubbles, beacon);
    hush(scene, null);
    expect(arrows.visible).toBe(true);
    hush(scene, "next");
    expect([arrows, bubbles, beacon].map(({ visible }) => visible)).toEqual([
      false,
      false,
      true,
    ]);
    hush(scene, "speech");
    expect(beacon.visible).toBe(false);
  });
});
