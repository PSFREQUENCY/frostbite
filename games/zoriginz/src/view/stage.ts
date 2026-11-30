import {
  ACESFilmicToneMapping,
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
  WebGLRenderTarget,
} from "three";

import { createFocusMaterial, type FocusUniforms } from "./focus.ts";

// The three-dimensional stage: a WebGL 2 renderer on its own canvas behind the game screen, the camera, and the two passes of a frame (the
// scene into a target that keeps its depth and its mips, then the focal dissolve onto the canvas). Where the browser has no WebGL 2, or
// draws without a graphics card, there is no stage and the screen draws the world flat: the chronicle plays the same either way.
export interface Stage {
  readonly camera: PerspectiveCamera;
  readonly focus: FocusUniforms;
  // Draws the scene through a camera (the stage's own if none) whose field of view, before it is opened out for a tall screen, is `fov`.
  draw(scene: Scene, eye?: PerspectiveCamera, fov?: number): void;
  readonly renderer: WebGLRenderer;
}

const aspect = 16 / 9;

// The field of view (degrees, up and down) for a canvas of a shape: the camera's own on a wide one, opened out on a tall phone screen.
export const fovFor = (fov: number, shape: number): number =>
  shape >= aspect
    ? fov
    : Math.min(
        88,
        (2 *
          Math.atan(
            Math.tan((fov * Math.PI) / 360) * Math.min(aspect / shape, 2.2),
          ) *
          180) /
          Math.PI,
      );

// How sharp the picture is drawn, stepped by the measured frame time: down a quarter while frames are slower than 40 a second, up a quarter
// while faster than a smooth 60, between one and the screen's own (at most two; a phone starts at one and a half).
export const nextRatio = (ratio: number, ms: number, most: number): number =>
  ms > 25
    ? Math.max(1, ratio - 0.25)
    : ms < 12
      ? Math.min(most, ratio + 0.25)
      : ratio;

const software =
  /swiftshader|llvmpipe|lavapipe|softpipe|software|basic render/iu;
export function drawsInSoftware(context: WebGL2RenderingContext): boolean {
  const info = context.getExtension("WEBGL_debug_renderer_info");
  if (info === null) return false;
  const name: unknown = context.getParameter(info.UNMASKED_RENDERER_WEBGL);
  return typeof name === "string" && software.test(name);
}

export interface StageOptions {
  // Draw even without a graphics card (for looking at frames in a headless browser; a player's browser never sets it).
  readonly allowSoftware?: boolean;
}

export function createStage(
  canvas: HTMLCanvasElement,
  options: StageOptions = {},
): Stage | null {
  if (typeof WebGL2RenderingContext === "undefined") return null;
  const context = canvas.getContext("webgl2", {
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!(context instanceof WebGL2RenderingContext)) return null;
  if (options.allowSoftware !== true && drawsInSoftware(context)) {
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return null;
  }
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: false, canvas, context });
  } catch {
    return null;
  }
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const camera = new PerspectiveCamera(50, aspect, 0.1, 6_000);
  const target = new WebGLRenderTarget(16, 16, {
    depthTexture: new DepthTexture(16, 16),
    generateMipmaps: true,
    magFilter: LinearFilter,
    minFilter: LinearMipmapLinearFilter,
    type: HalfFloatType,
  });
  const post = createFocusMaterial();
  post.uniforms.tColor.value = target.texture;
  post.uniforms.tDepth.value = target.depthTexture;
  const postScene = new Scene();
  postScene.add(new Mesh(new PlaneGeometry(2, 2), post));
  const postCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const most = Math.min(2, globalThis.devicePixelRatio || 1);
  let sharp =
    globalThis.matchMedia?.("(pointer: coarse)").matches === true
      ? Math.min(most, 1.5)
      : most;
  let fitted = "";
  let last = 0;
  let spent = 0;
  let frames = 0;
  return {
    camera,
    draw(scene, eye = camera, fov = 50) {
      const now = performance.now();
      const gap = now - last;
      last = now;
      if (gap > 0 && gap < 250) {
        spent += gap;
        frames += 1;
      }
      if (frames >= 40) {
        sharp = nextRatio(sharp, spent / frames, most);
        spent = 0;
        frames = 0;
      }
      // The picture is always 16:9, letterboxed in its box like the screen over it, so a point means the same on both.
      const boxWidth = canvas.clientWidth > 0 ? canvas.clientWidth : 960;
      const boxHeight = canvas.clientHeight > 0 ? canvas.clientHeight : 540;
      const width = Math.max(
        16,
        Math.round(Math.min(boxWidth, (boxHeight * 16) / 9)),
      );
      const height = Math.max(9, Math.round((width * 9) / 16));
      const size = `${String(width)}x${String(height)}@${String(sharp)}`;
      if (size !== fitted) {
        renderer.setPixelRatio(sharp);
        renderer.setSize(width, height, false);
        target.setSize(Math.round(width * sharp), Math.round(height * sharp));
        fitted = size;
      }
      eye.aspect = width / height;
      eye.fov = fovFor(fov, eye.aspect);
      eye.updateProjectionMatrix();
      post.uniforms.aspect.value = eye.aspect;
      post.uniforms.cameraNear.value = eye.near;
      post.uniforms.cameraFar.value = eye.far;
      renderer.setRenderTarget(target);
      renderer.render(scene, eye);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    },
    focus: post.uniforms,
    renderer,
  };
}
