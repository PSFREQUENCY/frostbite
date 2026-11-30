import {
  createGlCompositor,
  type Compositor,
  type Frame,
  type LayerSet,
} from "./focus/compositor.ts";
import { createCanvasCompositor, type Scratch } from "./focus/fallback.ts";
import {
  focalWidthFor,
  layerSize,
  layerSpecs,
  screenSize,
  type LayerName,
} from "./focus/math.ts";
import {
  createCloth,
  paintArchon,
  paintSigils,
  stepCloth,
} from "./paint/archon.ts";
import { paintFront } from "./paint/front.ts";
import { paintGround, paintMid } from "./paint/land.ts";
import { paintMountain } from "./paint/mountain.ts";
import { paintPeople } from "./paint/people.ts";
import { paintRing } from "./paint/ring.ts";
import { paintFar, paintSky } from "./paint/sky.ts";
import { paintBuildings } from "./paint/works.ts";
import { hex } from "./palette.ts";
import type { Ring } from "./rings.ts";
import { sceneHeight, sceneWidth, type SceneModel } from "./scene.ts";

// The Focus-Horizon renderer. Each frame it paints the five depth layers into canvases of their own resolution (the sky and the far layer
// small, repainted rarely; the focal and front layers at the screen's device pixels, every frame), then composites them through the focal
// dissolve: on the GPU when WebGL is there (in a canvas of its own, copied onto the screen), on the screen's 2D canvas otherwise. The screen
// canvas is always 2D, so losing the GPU, or never having one, falls back without replacing anything on the page.
export interface View {
  readonly chosen: number;
  readonly lantern: boolean;
  readonly offered: boolean;
  readonly pulse: number;
  readonly ring: Ring | null;
}

export interface RendererOptions {
  readonly makeCanvas: () => HTMLCanvasElement;
  // When true the world is drawn in three dimensions behind the screen, and the screen draws only what the hand can touch.
  readonly overlay?: () => boolean;
  readonly phone: () => boolean;
  readonly pixelRatio: () => number;
  readonly reducedMotion: () => boolean;
  readonly screen: HTMLCanvasElement;
}

export interface Renderer {
  kind(): Compositor["kind"] | "none";
  render(model: SceneModel, view: View, time: number): void;
}

interface Layer {
  readonly canvas: HTMLCanvasElement;
  readonly context: CanvasRenderingContext2D;
}

function farKey(model: SceneModel): string {
  const peaks = model.peaks
    .map((mark) => `${String(mark.peak)}:${String(Math.round(mark.x))}`)
    .join(",");
  const ahead = model.ahead
    .map((chunk) => `${chunk.terrain}${chunk.settlement ? "+" : ""}`)
    .join(",");
  return [model.mode, model.terrain, model.sky.top, peaks, ahead].join("|");
}

export function createRenderer(options: RendererOptions): Renderer {
  const screen = options.screen.getContext("2d");
  const scratches = new Map<string, Scratch>();
  const scratch = (width: number, height: number): Scratch | null => {
    const key = `${String(width)}x${String(height)}`;
    const kept = scratches.get(key);
    if (kept !== undefined) return kept;
    const canvas = options.makeCanvas();
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context === null) return null;
    scratches.set(key, { canvas, context });
    return { canvas, context };
  };
  let compositor: Compositor | null = null;
  let glCanvas: HTMLCanvasElement | null = null;
  let layers: Partial<Record<LayerName, Layer>> = {};
  let sized = "";
  let painted = "";
  let frames = 0;
  let last = 0;
  const cloth = createCloth();

  function setUp(): void {
    if (screen === null) return;
    const css =
      options.screen.clientWidth > 0 ? options.screen.clientWidth : 960;
    const focal = focalWidthFor(css, options.pixelRatio(), options.phone());
    const size = screenSize(css, options.pixelRatio(), focal);
    const key = `${String(focal)}:${String(size.width)}`;
    if (key === sized) return;
    sized = key;
    painted = "";
    options.screen.width = size.width;
    options.screen.height = size.height;
    layers = {};
    for (const spec of layerSpecs) {
      const { height, width } = layerSize(spec, focal);
      const canvas = options.makeCanvas();
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (context === null) continue;
      context.setTransform(
        width / sceneWidth,
        0,
        0,
        height / sceneHeight,
        0,
        0,
      );
      layers[spec.name] = { canvas, context };
    }
    glCanvas = options.makeCanvas();
    glCanvas.width = size.width;
    glCanvas.height = size.height;
    const gl2 = glCanvas.getContext("webgl2", {
      antialias: false,
      premultipliedAlpha: true,
    });
    const gl =
      gl2 ??
      glCanvas.getContext("webgl", {
        antialias: false,
        premultipliedAlpha: true,
      });
    compositor = gl === null ? null : createGlCompositor(gl, gl2 !== null);
    const flat = screen;
    if (compositor === null) glCanvas = null;
    else
      glCanvas.addEventListener("webglcontextlost", () => {
        compositor = createCanvasCompositor(flat, scratch);
      });
    compositor ??= createCanvasCompositor(flat, scratch);
  }

  function paintFocal(
    context: CanvasRenderingContext2D,
    model: SceneModel,
    view: View,
    time: number,
    dt: number,
  ): void {
    context.clearRect(0, 0, sceneWidth, sceneHeight);
    if (model.mode === "mountain") paintMountain(context, model, time);
    else if (model.mode === "summit") {
      stepCloth(cloth, dt, time);
      paintArchon(context, model.archon, time, cloth, view.pulse);
    } else {
      paintGround(context, model);
      paintBuildings(context, model, time);
      paintPeople(context, model, time, view.lantern);
    }
  }

  return {
    kind: () => compositor?.kind ?? "none",
    render(model, view, time) {
      if (options.overlay?.() === true && screen !== null) {
        const css =
          options.screen.clientWidth > 0 ? options.screen.clientWidth : 960;
        const size = screenSize(
          css,
          options.pixelRatio(),
          focalWidthFor(css, options.pixelRatio(), options.phone()),
        );
        if (options.screen.width !== size.width)
          options.screen.width = size.width;
        if (options.screen.height !== size.height)
          options.screen.height = size.height;
        screen.clearRect(0, 0, options.screen.width, options.screen.height);
        touchables(screen, model, view, options.reducedMotion() ? 0 : time);
        return;
      }
      setUp();
      const { far, focal, front, mid, sky } = layers;
      if (
        screen === null ||
        compositor === null ||
        !far ||
        !focal ||
        !front ||
        !mid ||
        !sky
      )
        return;
      const motion = !options.reducedMotion();
      const t = motion ? time : 0;
      const dt = Math.max(0, Math.min(0.1, time - last));
      last = time;
      if (frames % 3 === 0 || painted === "") paintSky(sky.context, model, t);
      const key = farKey(model);
      if (key !== painted) {
        paintFar(far.context, model);
        paintMid(mid.context, model);
        painted = key;
      }
      paintFocal(focal.context, model, view, t, motion ? dt : 0);
      paintFront(front.context, model, t, motion);
      frames += 1;
      const set: LayerSet = {
        far: far.canvas,
        focal: focal.canvas,
        front: front.canvas,
        mid: mid.canvas,
        sky: sky.canvas,
      };
      const frame: Frame = {
        aspect: sceneWidth / sceneHeight,
        aura: model.archon >= 0 ? model.archon + 1 : 0,
        auraStrength: model.archon >= 0 ? 1 : 0,
        focus: {
          x: model.focus.x / sceneWidth,
          y: model.focus.y / sceneHeight,
        },
        mist: hex(model.sky.mist),
        motion,
        time: t,
      };
      compositor.draw(set, frame);
      if (glCanvas !== null && compositor.kind !== "canvas")
        screen.drawImage(
          glCanvas,
          0,
          0,
          options.screen.width,
          options.screen.height,
        );
      touchables(screen, model, view, t);
    },
  };

  // What the hand can touch is drawn last, over the finished frame, so it is crisp wherever it is.
  function touchables(
    screen: CanvasRenderingContext2D,
    model: SceneModel,
    view: View,
    t: number,
  ): void {
    screen.save();
    screen.setTransform(
      options.screen.width / sceneWidth,
      0,
      0,
      options.screen.height / sceneHeight,
      0,
      0,
    );
    if (model.mode === "summit")
      paintSigils(screen, model.archon, t, view.pulse, view.offered);
    if (view.ring !== null) paintRing(screen, view.ring, view.chosen);
    screen.restore();
  }
}

// The renderer as the page makes it: scratch canvases from the document, the device's pixel ratio, a phone by its touch screen, and the
// reader's wish for less motion.
export const pageRenderer = (
  screen: HTMLCanvasElement,
  overlay: () => boolean,
  phone: () => boolean,
): Renderer =>
  createRenderer({
    makeCanvas: () => document.createElement("canvas"),
    overlay,
    phone,
    pixelRatio: () => window.devicePixelRatio,
    reducedMotion: () =>
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    screen,
  });
