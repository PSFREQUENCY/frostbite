// @vitest-environment jsdom
import { Vector3 } from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { freshUi } from "../src/page/director.ts";
import { attachThree, createDriver } from "../src/page/three.ts";
import { bandsPerPeak } from "../src/rules/constants.ts";
import { peaks } from "../src/rules/chunks.ts";
import { pageRenderer } from "../src/screen/renderer.ts";
import { wheelRing } from "../src/screen/rings.ts";
import { sceneOf } from "../src/screen/scene.ts";
import type { Hit } from "../src/screen/hit.ts";
import type { WorldView } from "../src/view/world.ts";
import { recording2d } from "./support/canvas.ts";
import { byId, loadPage, pointer } from "./support/dom.ts";
import { begin, shaped, testSeed } from "./support/worlds.ts";

beforeEach(loadPage);
afterEach(() => vi.restoreAllMocks());

// A world view that draws nothing and remembers what it was asked.
function fakeView(
  hit: Hit = { kind: "ground" },
  crossing: number | null = null,
) {
  const asked: string[] = [];
  const view: WorldView = {
    crossing: () => crossing,
    draw: (_state, _model, _selected, cues, hands) =>
      void asked.push(`draw ${String(cues.speaking)} ${String(hands.push.z)}`),
    hit: () => ({
      hit,
      point: hit.kind === "ground" ? new Vector3(1, 0, 2) : null,
    }),
    hold: () => void asked.push("hold"),
    orbit: (yaw, pitch) =>
      void asked.push(`orbit ${yaw.toFixed(3)} ${pitch.toFixed(3)}`),
    screenOf: (model) => model,
    walkTo: (point) => void asked.push(`walk ${String(point.x)}`),
    zoom: (by) => void asked.push(`zoom ${by.toFixed(3)}`),
  };
  return { asked, view };
}
const still = { push: { x: 0, z: 0 }, run: false, tilt: 0, turn: 0 };

describe("the page's side of the 3D world", () => {
  const world = begin();
  const model = sceneOf(world, null);

  it("cues the wanderer's deed, the wheel, the tunnel and a voice, and turns the camera as the hands or the idle page ask", () => {
    const { asked, view } = fakeView();
    const driver = createDriver(view, () => true);
    driver.accepted({ good: "", kind: "act", target: 2, verb: "offer" }, 1);
    driver.accepted({ kind: "wait", span: "season" }, 1);
    driver.accepted({ kind: "dig" }, 1);
    driver.accepted({ dir: 0, kind: "travel" }, 2, [
      {
        cause: -1,
        id: 1,
        kind: "sheltered",
        place: "",
        size: 0,
        week: 0,
        what: "",
        who: "",
      },
    ]);
    driver.spoke(2);
    driver.frame(
      world,
      model,
      freshUi,
      { ...still, push: { x: 0, z: 1 }, turn: 1 },
      2,
      true,
    );
    driver.frame(
      world,
      model,
      freshUi,
      { ...still, push: { x: 0, z: 1 }, turn: 1 },
      2.05,
      true,
    );
    driver.frame(
      world,
      model,
      { ...freshUi, ring: wheelRing(1, 1) },
      { ...still, push: { x: 0, z: 1 } },
      6,
      false,
    );
    expect(asked).toEqual([
      "orbit 0.000 0.000",
      "draw true 1",
      "orbit 0.090 0.000",
      "draw true 1",
      "orbit 0.008 0.000",
      "draw false 0",
    ]);
    expect(driver.keeps("north", world, freshUi)).toBe(true);
    expect(driver.keeps("dig", world, freshUi)).toBe(false);
    expect(
      driver.keeps(
        "north",
        shaped(world, (copy) => void (copy.climb = { band: 1, peak: 0 })),
        freshUi,
      ),
    ).toBe(false);
  });

  it("walks the wanderer over a chunk's edge only where the rules let it", () => {
    const refused = fakeView({ kind: "ground" }, 3);
    createDriver(refused.view, () => false).frame(
      world,
      model,
      freshUi,
      still,
      1,
      true,
    );
    expect(refused.asked).toContain("hold");
    const allowed = fakeView({ kind: "ground" }, 3);
    createDriver(allowed.view, () => true).frame(
      world,
      model,
      freshUi,
      still,
      1,
      true,
    );
    expect(allowed.asked).not.toContain("hold");
  });

  it("walks to ground that was tapped, and hands anything else to the director", () => {
    const ground = fakeView({ kind: "ground" });
    expect(
      createDriver(ground.view, () => true).tap(
        { x: 1, y: 1 },
        world,
        model,
        freshUi,
      ),
    ).toBeNull();
    expect(ground.asked).toEqual(["walk 1"]);
    const foot = peaks(testSeed)[0] ?? { x: 0, y: 0 };
    const atPeak = shaped(world, (copy) =>
      Object.assign(copy, { x: foot.x, y: foot.y }),
    );
    expect(
      createDriver(ground.view, () => true).tap(
        { x: 1, y: 1 },
        atPeak,
        model,
        freshUi,
      ),
    ).toEqual({ kind: "ground" });
    const person = fakeView({ id: 2, kind: "person" });
    expect(
      createDriver(person.view, () => true).tap(
        { x: 1, y: 1 },
        world,
        model,
        freshUi,
      ),
    ).toEqual({ id: 2, kind: "person" });
    const summit = shaped(world, (copy) => {
      copy.climb = { band: bandsPerPeak, peak: 0 };
      copy.communion = { answers: [], archon: 0, asked: [-1, -1, -1] };
    });
    expect(
      createDriver(person.view, () => true).tap(
        { x: 10, y: 10 },
        summit,
        sceneOf(summit, null),
        freshUi,
      ),
    ).toEqual({ kind: "sky" });
    expect(
      createDriver(person.view, () => true).tap(
        { x: 10, y: 10 },
        world,
        model,
        { ...freshUi, ring: wheelRing(1, 1) },
      ),
    ).toEqual({ kind: "sky" });
  });

  it("draws a frame whenever the browser is ready, not while paused, and passes a tap on the stage through", () => {
    const { asked, view } = fakeView({ id: 4, kind: "person" });
    const frames: ((time: number) => void)[] = [];
    let paused = false;
    let open = false;
    const shown: number[] = [];
    const tapped: (Hit | null)[] = [];
    const screen = byId("world", HTMLCanvasElement);
    vi.spyOn(screen, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 1600, 900),
    );
    attachThree(view, {
      active: () => true,
      choose: () => true,
      open: () => open,
      paused: () => paused,
      request: (callback) => void frames.push(callback),
      screen,
      show: (now) => void shown.push(now),
      state: () => world,
      tapped: (_point, hit) => void tapped.push(hit),
      ui: () => freshUi,
    });
    frames.shift()?.(16);
    paused = true;
    frames.shift()?.(32);
    expect(shown).toEqual([16]);
    expect(asked.filter((one) => one.startsWith("draw"))).toHaveLength(1);
    pointer(screen, "pointerdown", 1, 800, 450);
    pointer(screen, "pointerup", 1, 800, 450);
    open = true;
    pointer(screen, "pointerdown", 2, 800, 450);
    pointer(screen, "pointerup", 2, 800, 450);
    expect(tapped).toEqual([{ id: 4, kind: "person" }]);
    expect(frames).toHaveLength(1);
  });
});

describe("the page's 2D screen", () => {
  it("draws through the browser's own canvases, holding still where motion is unwanted", () => {
    const { context, painted } = recording2d();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
      kind: string,
    ) =>
      kind === "2d"
        ? context
        : null) as unknown as HTMLCanvasElement["getContext"]);
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const renderer = pageRenderer(
      byId("screen", HTMLCanvasElement),
      () => false,
      () => true,
    );
    renderer.render(
      sceneOf(begin(), null),
      { chosen: 0, lantern: false, offered: false, pulse: 0, ring: null },
      1,
    );
    expect(renderer.kind()).toBe("canvas");
    expect(painted.calls).toContain("drawImage");
    vi.unstubAllGlobals();
  });
});
