import { describe, expect, it } from "vitest";

import { bandsPerPeak } from "../src/rules/constants.ts";
import { peaks, terrains } from "../src/rules/chunks.ts";
import type { World } from "../src/rules/types.ts";
import { hitAt, stagePoint } from "../src/screen/hit.ts";
import { hex } from "../src/screen/palette.ts";
import { createRenderer, type View } from "../src/screen/renderer.ts";
import {
  answerChoices,
  deedRing,
  goodsRing,
  optionAt,
  optionPlaces,
  walkRing,
  wheelRing,
} from "../src/screen/rings.ts";
import {
  peakMarks,
  sceneOf,
  type SceneModel,
  type Weather,
} from "../src/screen/scene.ts";
import { fakeCanvas, fakeGl, recording2d } from "./support/canvas.ts";
import { away, begin, shaped, testSeed } from "./support/worlds.ts";

const view: View = {
  chosen: 0,
  lantern: false,
  offered: false,
  pulse: 0,
  ring: null,
};
const foot = peaks(testSeed)[1] ?? { x: 0, y: 0 };
const climbing = (band: number): World =>
  shaped(begin(), (copy) => {
    Object.assign(copy, { x: foot.x, y: foot.y });
    copy.climb = { band, peak: 1 };
    copy.relics.push({
      band: band + 1,
      entry: 0,
      item: "rope",
      owner: "Bren",
      peak: 1,
    });
  });
const listening = (archon: number): World =>
  shaped(climbing(bandsPerPeak), (copy) => {
    copy.communion = { answers: [], archon, asked: [-1, -1, -1] };
  });
const troubled = shaped(begin(), (copy) => {
  const place = copy.known[0];
  if (place === undefined) return;
  Object.assign(place, { banditry: 80, prosperity: 10 });
  place.works = [0, 1, 2, 3, 1, 0];
  place.built = [1, 1, 2, 3, 1, 0];
  const lio = place.people[4];
  if (lio !== undefined) lio.leader = true;
});
const worlds: readonly World[] = [
  begin(),
  away(begin()),
  troubled,
  climbing(2),
  listening(0),
  listening(1),
  listening(2),
];
const weathers: readonly Weather[] = [
  "ash",
  "clear",
  "embers",
  "mist",
  "rain",
  "snow",
  "spores",
  "storm",
];

function rig(
  gl: "none" | "webgl" | "webgl2",
  options: { overlay?: boolean; reduced?: boolean; screen?: boolean } = {},
) {
  const screen = recording2d();
  const lost: (() => void)[] = [];
  const made: ReturnType<typeof fakeGl>[] = [];
  const renderer = createRenderer({
    makeCanvas: () => {
      const fake = fakeGl();
      made.push(fake);
      const canvas = fakeCanvas({
        "2d": recording2d().context,
        ...(gl === "none" ? {} : { [gl]: fake.gl }),
      });
      lost.push(canvas.lose);
      return canvas.canvas;
    },
    overlay: () => options.overlay === true,
    phone: () => false,
    pixelRatio: () => 2,
    reducedMotion: () => options.reduced === true,
    screen: fakeCanvas(options.screen === false ? {} : { "2d": screen.context })
      .canvas,
  });
  return { lost, made, renderer, screen };
}

describe("the Focus-Horizon renderer", () => {
  it("composites the five layers on the GPU where there is one, and on the 2D screen where it is lost", () => {
    const { lost, made, renderer, screen } = rig("webgl2");
    expect(renderer.kind()).toBe("none");
    renderer.render(sceneOf(begin(), null), view, 1);
    expect(renderer.kind()).toBe("webgl2");
    expect(made.some(({ calls }) => calls.includes("drawArrays"))).toBe(true);
    expect(screen.painted.calls).toContain("drawImage");
    for (const lose of lost) lose();
    renderer.render(sceneOf(begin(), null), view, 1.1);
    expect(renderer.kind()).toBe("canvas");
  });

  it("draws every scene, weather, season and land, with rings and sigils over them", () => {
    for (const gl of ["webgl", "none"] as const) {
      const { renderer, screen } = rig(gl);
      let time = 0;
      for (const world of worlds) {
        const base = sceneOf(world, world.known[0]?.people[2]?.id ?? null);
        for (const [index, weather] of weathers.entries()) {
          const model: SceneModel = {
            ...base,
            season: index % 4,
            terrain: terrains[index % terrains.length] ?? "meadow",
            weather,
          };
          time += 0.5;
          renderer.render(
            model,
            {
              ...view,
              lantern: index % 2 === 0,
              offered: index % 3 === 0,
              pulse: (index % 4) / 4,
            },
            time,
          );
        }
        const ring =
          base.mode === "summit" ? null : deedRing(2, "Wren", 800, 450);
        renderer.render(base, { ...view, chosen: 1, ring }, time + 1);
      }
      expect(renderer.kind()).toBe(gl === "none" ? "canvas" : "webgl");
      expect(screen.painted.calls.length).toBeGreaterThan(50);
    }
  });

  it("draws only what the hand can touch when the world is drawn behind it, and nothing without a 2D screen", () => {
    const { renderer, screen } = rig("webgl2", {
      overlay: true,
      reduced: true,
    });
    renderer.render(
      sceneOf(listening(0), null),
      { ...view, ring: wheelRing(800, 300) },
      2,
    );
    expect(renderer.kind()).toBe("none");
    expect(screen.painted.texts).toContain("Season");
    const blind = rig("webgl2", { screen: false });
    blind.renderer.render(sceneOf(begin(), null), view, 1);
    expect(blind.renderer.kind()).toBe("none");
  });

  it("holds still for a reader who wants less motion", () => {
    const { renderer } = rig("none", { reduced: true });
    for (let frame = 0; frame < 4; frame += 1)
      renderer.render(sceneOf(climbing(3), null), view, frame);
    expect(renderer.kind()).toBe("canvas");
  });
});

describe("the scene a chronicle shows", () => {
  it("is the village, the wild, the mountain or an Archon's summit", () => {
    expect(worlds.map((world) => sceneOf(world, null).mode)).toEqual([
      "settlement",
      "wild",
      "settlement",
      "mountain",
      "summit",
      "summit",
      "summit",
    ]);
    const village = sceneOf(begin(), 2);
    expect(village.people.find((one) => one.id === 2)?.selected).toBe(true);
    expect(village.focus.x).toBe(village.people.find((one) => one.id === 2)?.x);
    expect(sceneOf(troubled, null)).toMatchObject({
      troubled: true,
      weather: expect.any(String),
    });
    expect(sceneOf(climbing(2), null).relics).toBe(1);
    expect(sceneOf(listening(2), null).weather).toBe("spores");
    const marks = peakMarks(shaped(begin(), (copy) => void (copy.heading = 2)));
    expect(
      marks.every((mark) => mark.height >= 140 && mark.height <= 400),
    ).toBe(true);
    expect(
      peakMarks(
        shaped(begin(), (copy) =>
          Object.assign(copy, { x: foot.x, y: foot.y }),
        ),
      ),
    ).not.toContainEqual(expect.objectContaining({ peak: 1 }));
  });

  it("is touched where it was drawn: a person, a work, a sigil, the ground or the sky", () => {
    const village = sceneOf(troubled, null);
    const wren = village.people.find((one) => one.id === 2);
    expect(hitAt(village, wren?.x ?? 0, (wren?.y ?? 0) - 40)).toEqual({
      id: 2,
      kind: "person",
    });
    const work = village.buildings[0];
    expect(hitAt({ ...village, people: [] }, work?.x ?? 0, 700)).toEqual({
      index: work?.index,
      kind: "work",
    });
    expect(hitAt({ ...village, buildings: [], people: [] }, 800, 100)).toEqual({
      kind: "sky",
    });
    expect(hitAt({ ...village, buildings: [], people: [] }, 800, 860)).toEqual({
      kind: "ground",
    });
    const summit = sceneOf(listening(0), null);
    expect(hitAt(summit, 10, 10)).toEqual({ kind: "sky" });
    expect(hitAt(summit, 10, 890)).toEqual({ kind: "ground" });
    expect(
      [0, 1, 2, 3].map((stance) => hitAt(summit, ...sigil(stance))),
    ).toEqual([0, 1, 2, 3].map((stance) => ({ kind: "sigil", stance })));
    expect(
      stagePoint({ height: 450, left: 10, top: 20, width: 800 }, 410, 245),
    ).toEqual({ x: 800, y: 450 });
    expect(
      stagePoint({ height: 0, left: 0, top: 0, width: 800 }, 1, 1),
    ).toBeNull();
    expect(
      stagePoint({ height: 450, left: 0, top: 0, width: 800 }, 900, 10),
    ).toBeNull();
  });

  it("opens rings of deeds, wares, ways and time, and reads a tap against the same places", () => {
    expect(
      deedRing(2, "Wren", 800, 450).options.map((one) => one.label),
    ).toHaveLength(8);
    expect(deedRing(-7, "Wynbrook", 800, 450).options).toHaveLength(2);
    expect(deedRing(-1, "The mill", 0, 0)).toMatchObject({ x: 226, y: 226 });
    expect(
      goodsRing(begin(), 4, 800, 450)?.options.map((one) => one.label),
    ).toEqual(["pitons", "rope"]);
    expect(goodsRing(begin(), 0, 800, 450)).toBeNull();
    expect(goodsRing(begin(), 99, 800, 450)).toBeNull();
    // Eight ways and, away from a foot, the journey to the nearest peak.
    expect(walkRing(begin(), 800, 450).options).toHaveLength(9);
    expect(walkRing(begin(), 800, 450).options.at(-1)).toMatchObject({
      choice: { kind: "journey" },
      label: "Peak",
    });
    const atFoot = shaped(begin(), (copy) =>
      Object.assign(copy, { x: foot.x, y: foot.y }),
    );
    expect(walkRing(atFoot, 800, 450).options.at(-1)?.label).toBe("Climb");
    expect(
      walkRing(climbing(2), 800, 450).options.map((one) => one.label),
    ).toEqual(["Up", "Down"]);
    expect(
      walkRing(climbing(bandsPerPeak), 800, 450).options.map(
        (one) => one.label,
      ),
    ).toEqual(["Down"]);
    const wheel = wheelRing(800, 450);
    const places = optionPlaces(wheel);
    expect(optionAt(wheel, places[3]?.x ?? 0, places[3]?.y ?? 0)).toBe(3);
    expect(optionAt(wheel, 800, 450)).toBe(-1);
    expect(answerChoices.map((one) => one.choice)).toEqual(
      [0, 1, 2, 3].map((answer) => ({ answer, kind: "commune" })),
    );
    expect(hex("#ff8000")).toEqual([1, 128 / 255, 0]);
  });
});

function sigil(stance: number): [number, number] {
  const summit = sceneOf(listening(0), null);
  for (let x = 0; x <= 1600; x += 20)
    for (let y = 0; y <= 900; y += 20) {
      const hit = hitAt(summit, x, y);
      if (hit.kind === "sigil" && hit.stance === stance) return [x, y];
    }
  return [-1, -1];
}
