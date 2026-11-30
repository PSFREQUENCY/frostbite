// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { attachControls } from "../src/page/controls.ts";
import { attachHands3d } from "../src/page/hands3d.ts";
import { byId, key, loadPage, pointer } from "./support/dom.ts";

beforeEach(loadPage);
afterEach(() => vi.restoreAllMocks());

const still = { push: { x: 0, z: 0 }, run: false, tilt: 0, turn: 0 };

describe("the keys and the screen", () => {
  it("send a key's action and a primary touch to the director, until told to stop", () => {
    const screen = byId("screen", HTMLCanvasElement);
    const actions: string[] = [];
    const taps: string[] = [];
    const stop = attachControls(screen, {
      key: (action) => actions.push(action),
      tap: (x, y) => taps.push(`${String(x)},${String(y)}`),
    });
    key("keydown", "KeyG");
    key("keyup", "KeyG");
    key("keydown", "Slash");
    pointer(screen, "pointerdown", 1, 30, 40);
    pointer(screen, "pointerdown", 1, 30, 40, 2);
    stop();
    key("keydown", "KeyH");
    pointer(screen, "pointerdown", 1, 5, 5);
    expect(actions).toEqual(["dig", "speak"]);
    expect(taps).toEqual(["30,40"]);
  });
});

describe("the hands in the world", () => {
  it("walk with held keys the way the camera looks, run with Shift, turn with Q and E, and let go on blur", () => {
    const screen = byId("world", HTMLCanvasElement);
    const hands = attachHands3d(window, screen, {
      orbit: vi.fn(),
      tap: vi.fn(),
      zoom: vi.fn(),
    });
    key("keydown", "KeyW");
    key("keydown", "KeyD");
    key("keydown", "ShiftLeft");
    key("keydown", "KeyE");
    const read = hands.read();
    expect(read.push.x).toBeCloseTo(Math.SQRT1_2);
    expect(read.push.z).toBeCloseTo(Math.SQRT1_2);
    expect(read).toMatchObject({ run: true, tilt: 0, turn: 1 });
    key("keyup", "KeyE");
    key("keydown", "KeyQ");
    expect(hands.read().turn).toBe(-1);
    window.dispatchEvent(new Event("blur"));
    expect(hands.read()).toEqual(still);
    key("keydown", "KeyW", byId("intent", HTMLInputElement));
    expect(hands.read().push.z).toBe(0);
    hands.stop();
    key("keydown", "KeyS");
    expect(hands.read().push.z).toBe(0);
  });

  it("turn the camera with a drag, zoom with a pinch or the wheel, and tap where a touch did not move", () => {
    const screen = byId("world", HTMLCanvasElement);
    const orbit = vi.fn();
    const tap = vi.fn();
    const zoom = vi.fn();
    const hands = attachHands3d(window, screen, { orbit, tap, zoom });
    pointer(screen, "pointermove", 9, 1, 1);
    pointer(screen, "pointerdown", 1, 100, 100);
    pointer(screen, "pointermove", 1, 104, 100);
    expect(orbit).not.toHaveBeenCalled();
    pointer(screen, "pointermove", 1, 140, 120);
    expect(orbit).toHaveBeenCalledTimes(1);
    pointer(screen, "pointerup", 1, 140, 120);
    expect(tap).not.toHaveBeenCalled();
    pointer(screen, "pointerdown", 2, 300, 300);
    pointer(screen, "pointerup", 2, 300, 300);
    expect(tap).toHaveBeenCalledWith(300, 300);
    pointer(screen, "pointerdown", 3, 100, 100);
    pointer(screen, "pointerdown", 4, 200, 100);
    pointer(screen, "pointermove", 4, 220, 100);
    pointer(screen, "pointermove", 4, 260, 100);
    expect(zoom).toHaveBeenCalledTimes(1);
    pointer(screen, "pointercancel", 4, 260, 100);
    pointer(screen, "pointerup", 3, 100, 100);
    screen.dispatchEvent(
      new WheelEvent("wheel", { cancelable: true, deltaY: 200 }),
    );
    expect(zoom.mock.lastCall?.[0]).toBeCloseTo(0.3);
    hands.stop();
  });

  it("read a gamepad's sticks past their dead zone, and its first button as run", () => {
    const pad = {
      axes: [0.5, -1, 0.1, 0.6],
      buttons: [{ pressed: true }],
      connected: true,
    } as unknown as Gamepad;
    const hands = attachHands3d(
      window,
      byId("world", HTMLCanvasElement),
      { orbit: vi.fn(), tap: vi.fn(), zoom: vi.fn() },
      () => [null, pad],
    );
    const read = hands.read();
    expect(read.push.x).toBeCloseTo(0.5 / Math.hypot(0.5, 1));
    expect(read).toMatchObject({ run: true, tilt: 0.6, turn: 0 });
    hands.stop();
  });
});
