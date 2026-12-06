import {
  ACESFilmicToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { paintShader } from "./paint.ts";
import type { Quality } from "./quality.ts";

// The stage the arena is drawn on: a WebGL renderer on the page's world canvas, filmic tone mapping, soft shadows from the key light,
// a dim room for the gold to reflect, bloom for the glows and, last, the oil paint. Where the browser has no WebGL there is no stage,
// and the page says so and stays usable.

export interface Stage {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  render(seconds: number, flash: number, flashColour: readonly [number, number, number]): void;
  resize(width: number, height: number): void;
  apply(quality: Quality): void;
}

export function createStage(canvas: HTMLCanvasElement, quality: Quality): Stage | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: false, canvas, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = environment;
  scene.environmentIntensity = 0.35;
  const camera = new PerspectiveCamera(42, 16 / 9, 0.1, 400);
  const composer = new EffectComposer(renderer);
  const bloom = new UnrealBloomPass(new Vector2(640, 360), 0.32, 0.35, 1.05);
  const paint = new ShaderPass(paintShader);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(paint);
  let size: readonly [number, number] = [640, 360];
  const set = (name: string, value: unknown): void => {
    const uniform: { value: unknown } | undefined = paint.uniforms[name];
    if (uniform !== undefined) uniform.value = value;
  };
  const apply = (next: Quality): void => {
    renderer.setPixelRatio(Math.min(next.pixels, globalThis.devicePixelRatio || 1));
    composer.setPixelRatio(Math.min(next.pixels, globalThis.devicePixelRatio || 1));
    renderer.shadowMap.enabled = next.shadows > 0;
    bloom.enabled = next.bloom;
    set("radius", next.brush);
    set("spacing", next.brush >= 4 ? 2 : next.brush >= 3 ? 1.6 : 1.2);
    resize(size[0], size[1]);
  };
  const resize = (width: number, height: number): void => {
    size = [width, height];
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    const ratio = renderer.getPixelRatio();
    set("resolution", new Vector2(width * ratio, height * ratio));
  };
  apply(quality);
  return {
    apply,
    camera,
    render(seconds, flash, flashColour) {
      set("time", seconds % 100);
      set("flash", flash);
      set("flashColour", [...flashColour]);
      composer.render();
    },
    renderer,
    resize,
    scene,
  };
}

// Whether the picture is drawn in software (SwiftShader, llvmpipe, the basic render driver), by what the graphics context says it runs
// on: then the page starts on the lightest quality step.
interface Describes {
  getExtension(name: "WEBGL_debug_renderer_info"): { readonly UNMASKED_RENDERER_WEBGL: number } | null;
  getParameter(name: number): unknown;
}
export function isSoftware(context: Describes): boolean {
  try {
    const info = context.getExtension("WEBGL_debug_renderer_info");
    const name = info === null ? "" : String(context.getParameter(info.UNMASKED_RENDERER_WEBGL));
    return /swiftshader|llvmpipe|software|basic render/i.test(name);
  } catch {
    return false;
  }
}
