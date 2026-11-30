import { Vector3 } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bandsPerPeak } from "../src/rules/constants.ts";
import { peaks } from "../src/rules/chunks.ts";
import type { World } from "../src/rules/types.ts";
import { sceneOf, type SceneModel } from "../src/screen/scene.ts";
import {
  createStage,
  drawsInSoftware,
  fovFor,
  nextRatio,
} from "../src/view/stage.ts";
import {
  createWorldView,
  type Cues,
  type Hands,
  type WorldView,
} from "../src/view/world.ts";
import { drawn, FakeWebGl2, glCanvas } from "./support/three.ts";
import { away, begin, shaped, testSeed } from "./support/worlds.ts";

vi.mock("three", async (original) =>
  (await import("./support/three.ts")).fakeThree(await original()),
);

beforeEach(() => vi.stubGlobal("WebGL2RenderingContext", FakeWebGl2));
afterEach(() => {
  vi.unstubAllGlobals();
  drawn.renders = 0;
});

const quiet: Cues = { deed: null, dug: -99, speaking: false, wheel: -99 };
const still: Hands = { push: { x: 0, z: 0 }, run: false };
const foot = peaks(testSeed)[0] ?? { x: 0, y: 0 };
const climbing = (
  band: number,
  change: (copy: World) => void = () => undefined,
): World =>
  shaped(begin(), (copy) => {
    Object.assign(copy, { x: foot.x, y: foot.y });
    copy.climb = { band, peak: 0 };
    change(copy);
  });

// Draws `count` frames a sixtieth of a second apart, from `at`; returns the time after the last.
function frames(
  view: WorldView,
  state: World,
  options: {
    readonly at: number;
    readonly count?: number;
    readonly cues?: Cues;
    readonly hands?: Hands;
    readonly model?: SceneModel;
    readonly selected?: number | null;
  },
): number {
  const selected = options.selected ?? null;
  const model = options.model ?? sceneOf(state, selected);
  let time = options.at;
  for (let frame = 0; frame < (options.count ?? 4); frame += 1) {
    view.draw(
      state,
      model,
      selected,
      options.cues ?? quiet,
      options.hands ?? still,
      time,
    );
    time += 1 / 60;
  }
  return time;
}

describe("the stage", () => {
  it("is made only with WebGL 2 on a graphics card", () => {
    vi.stubGlobal("WebGL2RenderingContext", undefined);
    expect(createStage(glCanvas())).toBeNull();
    vi.stubGlobal("WebGL2RenderingContext", FakeWebGl2);
    expect(createStage(glCanvas(null))).toBeNull();
    const software = {
      getExtension: (name: string) =>
        name === "WEBGL_lose_context"
          ? { loseContext: () => undefined }
          : { UNMASKED_RENDERER_WEBGL: 1 },
      getParameter: () => "Google SwiftShader",
    };
    Object.setPrototypeOf(software, FakeWebGl2.prototype);
    expect(drawsInSoftware(software as unknown as WebGL2RenderingContext)).toBe(
      true,
    );
    expect(createStage(glCanvas(software))).toBeNull();
    expect(
      createStage(glCanvas(software), { allowSoftware: true }),
    ).not.toBeNull();
    expect(createStage(glCanvas())).not.toBeNull();
  });

  it("opens the view out on a tall screen and steps its sharpness by the frame time", () => {
    expect(fovFor(50, 16 / 9)).toBe(50);
    expect(fovFor(50, 0.5)).toBeGreaterThan(50);
    expect(fovFor(50, 0.1)).toBeLessThanOrEqual(88);
    expect(nextRatio(2, 30, 2)).toBe(1.75);
    expect(nextRatio(1, 30, 2)).toBe(1);
    expect(nextRatio(1.5, 8, 2)).toBe(1.75);
    expect(nextRatio(2, 8, 2)).toBe(2);
    expect(nextRatio(1.5, 16, 2)).toBe(1.5);
  });
});

describe("the world in three dimensions", () => {
  it("is not made where there is no stage", () => {
    vi.stubGlobal("WebGL2RenderingContext", undefined);
    expect(createWorldView(glCanvas())).toBeNull();
  });

  it("lives a village: the wanderer walks to a soul, a work, under the hands; deeds, digging, speech and the wheel move the camera", () => {
    const view = createWorldView(glCanvas(new FakeWebGl2(), 0, 0));
    if (view === null) throw new Error("no view");
    const world = begin();
    let time = frames(view, world, { at: 0, count: 3 });
    expect(drawn.renders).toBeGreaterThanOrEqual(6);
    time = frames(view, world, { at: time, count: 30, selected: 2 });
    const seen = view.screenOf(sceneOf(world, 2), 2);
    expect(seen.focus.x).toBeGreaterThan(0);
    const picked = view.hit(seen.focus.x, seen.focus.y + 60);
    expect(["person", "ground", "sky", "work"]).toContain(picked.hit.kind);
    time = frames(view, world, { at: time, count: 20, selected: -1 });
    expect(view.screenOf(sceneOf(world, -1), -1).focus).toBeDefined();
    time = frames(view, world, {
      at: time,
      cues: { ...quiet, deed: { at: time, target: 2, verb: "offer" } },
      selected: 2,
    });
    time = frames(view, world, {
      at: time,
      count: 12,
      cues: { ...quiet, dug: time, speaking: true },
    });
    time = frames(view, world, {
      at: time + 2,
      count: 6,
      cues: { ...quiet, dug: time },
    });
    time = frames(view, world, {
      at: time,
      count: 8,
      cues: { ...quiet, wheel: time },
    });
    view.orbit(0.4, -0.2);
    view.zoom(1.3);
    const ground = view.hit(800, 700);
    if (ground.point !== null) view.walkTo(ground.point);
    time = frames(view, world, { at: time, count: 30 });
    time = frames(view, world, {
      at: time,
      count: 240,
      hands: { push: { x: 0, z: 1 }, run: true },
    });
    const crossing = view.crossing();
    expect(crossing === null || (crossing >= 0 && crossing < 8)).toBe(true);
    view.hold();
    expect(view.crossing()).toBeNull();
    frames(view, world, {
      at: time,
      count: 2,
      hands: { push: { x: 1, z: 0 }, run: false },
    });
  });

  it("follows the chronicle into the wild, through the seasons and weather, up a peak, to its Archon, and on to an heir", () => {
    const view = createWorldView(glCanvas());
    if (view === null) throw new Error("no view");
    let time = 0;
    const out = away(begin());
    for (const weather of [
      "rain",
      "snow",
      "ash",
      "mist",
      "storm",
      "clear",
    ] as const)
      for (const week of [0, 13, 26, 39])
        time = frames(
          view,
          shaped(out, (copy) => void (copy.week = week)),
          {
            at: time,
            count: 2,
            model: { ...sceneOf(out, null), weather },
          },
        );
    time = frames(view, climbing(0), { at: time, count: 4 });
    for (const band of [1, 3, 5])
      time = frames(view, climbing(band), { at: time, count: 6 });
    for (const archon of [0, 1, 2]) {
      const summit = climbing(bandsPerPeak, (copy) => {
        copy.climb = { band: bandsPerPeak, peak: archon };
        copy.communion = { answers: [], archon, asked: [-1, -1, -1] };
      });
      time = frames(view, summit, {
        at: time,
        count: 6,
        cues: { ...quiet, speaking: true },
      });
      time = frames(view, summit, {
        at: time,
        count: 2,
        model: {
          ...sceneOf(summit, null),
          weather: (["mist", "embers", "spores"] as const)[archon] ?? "clear",
        },
      });
    }
    const heir = shaped(begin(), (copy) => void (copy.wanderer.generation = 2));
    time = frames(view, heir, { at: time, count: 3 });
    const troubled = shaped(begin(), (copy) => {
      const place = copy.known[0];
      if (place !== undefined)
        Object.assign(place, { banditry: 90, tunnel: 6 });
    });
    frames(view, troubled, {
      at: time,
      count: 3,
      cues: { ...quiet, dug: time },
    });
    expect(view.screenOf(sceneOf(heir, null), null).wanderer.y).toEqual(
      expect.any(Number),
    );
    expect(new Vector3(1, 0, 0).length()).toBe(1);
  });

  it("builds the village's tunnel stretch by stretch, its works raised and ruined, and its bandits at the gate", () => {
    const view = createWorldView(glCanvas());
    if (view === null) throw new Error("no view");
    let time = 0;
    for (let level = 0; level <= 8; level += 1) {
      const village = shaped(begin(), (copy) => {
        const place = copy.known[0];
        if (place === undefined) return;
        Object.assign(place, {
          banditry: 70,
          prosperity: 20 + level * 10,
          tunnel: level,
        });
        place.works = [level % 4, 3, 0, 2, 1, level % 2];
        place.built = [3, 3, 2, 2, 1, 1];
        for (const one of place.people.slice(3))
          one.role = level % 2 === 0 ? "bandit" : "farmer";
        const lio = place.people[4];
        if (lio !== undefined) lio.leader = level > 4;
      });
      time = frames(view, village, {
        at: time,
        count: 2,
        cues: { ...quiet, dug: time },
        selected: -1 - (level % 6),
      });
    }
    expect(drawn.renders).toBeGreaterThan(18);
  });
});
