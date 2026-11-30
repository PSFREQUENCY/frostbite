import { peakAt } from "../rules/chunks.ts";
import type { Entry, Verb, World } from "../rules/types.ts";
import { hitAt, stagePoint, type Hit } from "../screen/hit.ts";
import type { Choice } from "../screen/rings.ts";
import { sceneOf, type SceneModel } from "../screen/scene.ts";
import type { Cues, WorldView } from "../view/world.ts";
import type { Action, Ui } from "./director.ts";
import { attachHands3d } from "./hands3d.ts";

// The page's side of the three-dimensional world: each frame it draws the world with what the hands are doing and the story's cues (the
// last deed, the wheel of time, a voice speaking), turns a walk over a chunk's edge into a travel the rules may refuse, and turns a tap
// into a walk to where it landed or into the director's tap, on whatever it hit.
export interface Driver {
  // Tells the world a choice was accepted (for the wanderer's deed, the camera's moments), or that someone spoke.
  accepted(choice: Choice, time: number, news?: readonly Entry[]): void;
  frame(
    state: World,
    model: SceneModel,
    ui: Ui,
    hands: Hands,
    time: number,
    playing: boolean,
  ): void;
  // Keys the director should not take while the wanderer walks freely (the arrows walk, they do not travel).
  keeps(action: Action, state: World, ui: Ui): boolean;
  spoke(time: number): void;
  // What a tap at a point of the stage does: walk there (null), or hand the director this hit.
  tap(
    point: { readonly x: number; readonly y: number },
    state: World,
    model: SceneModel,
    ui: Ui,
  ): Hit | null;
}

export interface Hands {
  readonly push: { readonly x: number; readonly z: number };
  readonly run: boolean;
  readonly tilt: number;
  readonly turn: number;
}

const walking: ReadonlySet<Action> = new Set([
  "east",
  "north",
  "northEast",
  "northWest",
  "south",
  "southEast",
  "southWest",
  "west",
]);

export function createDriver(
  view: WorldView,
  travel: (dir: number) => boolean,
): Driver {
  let deed: { at: number; target: number; verb: Verb } | null = null;
  let wheel = -99;
  let dug = -99;
  let quiet = -99;
  let last = -1;
  return {
    accepted(choice, time, news = []) {
      if (choice.kind === "act")
        deed = { at: time, target: choice.target, verb: choice.verb };
      if (choice.kind === "wait") wheel = time;
      if (
        choice.kind === "dig" ||
        news.some((entry) => entry.kind === "sheltered")
      )
        dug = time;
    },
    frame(state, model, ui, hands, time, playing) {
      const dt = last < 0 ? 0 : Math.min(0.1, time - last);
      last = time;
      if (hands.turn !== 0 || hands.tilt !== 0)
        view.orbit(hands.turn * dt * 1.8, hands.tilt * dt * 1.2);
      // Before a chronicle begins, the place turns slowly round the waiting wanderer.
      if (!playing) view.orbit(dt * 0.08, 0);
      const cues: Cues = { deed, dug, speaking: time < quiet, wheel };
      const still = { push: { x: 0, z: 0 }, run: false };
      view.draw(
        state,
        model,
        ui.selected,
        cues,
        playing && ui.ring === null ? hands : still,
        time,
      );
      const dir = playing ? view.crossing() : null;
      if (dir !== null && !travel(dir)) view.hold();
    },
    keeps: (action, state, ui) =>
      walking.has(action) && ui.ring === null && state.climb.band === 0,
    spoke(time) {
      quiet = time + 2.6;
    },
    tap(point, state, model, ui) {
      if (model.mode === "summit" || ui.ring !== null)
        return hitAt(model, point.x, point.y);
      const { hit, point: at } = view.hit(point.x, point.y);
      // Ground away from a peak's foot and off a climb is somewhere to walk to; anything else is the director's to answer.
      if (
        hit.kind === "ground" &&
        at !== null &&
        state.climb.band === 0 &&
        peakAt(state.seed, state.x, state.y) < 0
      ) {
        view.walkTo(at);
        return null;
      }
      return hit;
    },
  };
}

export interface ThreeOptions {
  readonly active: () => boolean;
  readonly choose: (choice: Choice) => boolean;
  readonly open: () => boolean;
  readonly pads?: () => readonly (Gamepad | null)[];
  readonly paused: () => boolean;
  readonly request?: (callback: (time: number) => void) => void;
  readonly screen: HTMLCanvasElement;
  readonly show: (now: number) => void;
  readonly state: () => World;
  // A tap on the stage landed: on ground walked to (null), or on something for the director.
  readonly tapped: (
    point: { readonly x: number; readonly y: number },
    hit: Hit | null,
  ) => void;
  readonly ui: () => Ui;
}

// Joins the world to the page: the hands, a tap's meaning, and a frame drawn whenever the browser is ready for one (not while paused).
export function attachThree(view: WorldView, options: ThreeOptions): Driver {
  const driver = createDriver(view, (dir) =>
    options.choose({ dir, kind: "travel" }),
  );
  const request =
    options.request ??
    ((callback: (time: number) => void) =>
      void requestAnimationFrame(callback));
  const pads =
    options.pads ??
    (() =>
      typeof navigator.getGamepads === "function"
        ? navigator.getGamepads()
        : []);
  const hands = attachHands3d(
    window,
    options.screen,
    {
      orbit: (yaw, pitch) => view.orbit(yaw, pitch),
      tap(clientX, clientY) {
        const point = stagePoint(
          options.screen.getBoundingClientRect(),
          clientX,
          clientY,
        );
        if (point === null || !options.active() || options.open()) return;
        const state = options.state();
        const model = sceneOf(state, options.ui().selected);
        options.tapped(point, driver.tap(point, state, model, options.ui()));
      },
      zoom: (by) => view.zoom(by),
    },
    pads,
  );
  const draw = (now: number): void => {
    if (!options.paused()) {
      const state = options.state();
      driver.frame(
        state,
        sceneOf(state, options.ui().selected),
        options.ui(),
        hands.read(),
        now / 1000,
        options.active(),
      );
      options.show(now);
    }
    request(draw);
  };
  request(draw);
  return driver;
}
