import { describe, expect, it } from "vitest";

import {
  buildProgram,
  createGlCompositor,
} from "../src/screen/focus/compositor.ts";
import { createCanvasCompositor } from "../src/screen/focus/fallback.ts";
import {
  fragmentSource,
  uniformNames,
  vertexSource,
} from "../src/screen/focus/glsl.ts";
import {
  dissolveAt,
  fadeRadius,
  focalWidthFor,
  focusRadius,
  layerSize,
  layerSpecs,
  screenSize,
  smoothstep,
} from "../src/screen/focus/math.ts";
import { fakeCanvas, fakeGl, recording2d } from "./support/canvas.ts";

const layer = (name: string) => {
  const found = layerSpecs.find((one) => one.name === name);
  if (found === undefined) throw new Error(name);
  return found;
};
const layers = Object.fromEntries(
  ["sky", "far", "mid", "focal", "front"].map((name) => [
    name,
    fakeCanvas({}).canvas,
  ]),
) as Record<"far" | "focal" | "front" | "mid" | "sky", HTMLCanvasElement>;
const frame = {
  aspect: 16 / 9,
  aura: 1,
  auraStrength: 0.5,
  focus: { x: 0.5, y: 0.6 },
  mist: [0.5, 0.6, 0.7] as const,
  motion: true,
  time: 2,
};

describe("the 4K-to-lo-res focal dissolve, in numbers", () => {
  it("keeps the focal layer sharp at the eye and dissolves the rest with depth and distance", () => {
    expect(smoothstep(0, 1, -1)).toBe(0);
    expect(smoothstep(0, 1, 0.5)).toBe(0.5);
    expect(smoothstep(0, 1, 2)).toBe(1);
    const eye = { x: 0.5, y: 0.5 };
    expect(dissolveAt(layer("focal"), eye, eye, 16 / 9)).toBe(0);
    expect(dissolveAt(layer("focal"), { x: 1, y: 1 }, eye, 16 / 9)).toBeCloseTo(
      0.85,
    );
    expect(dissolveAt(layer("sky"), eye, eye, 1)).toBe(0.5);
    expect(
      dissolveAt(
        layer("far"),
        { x: 0.5, y: 0.5 + (focusRadius + fadeRadius) / 2 },
        eye,
        1,
      ),
    ).toBeGreaterThan(0.4);
  });

  it("sizes each layer as a power of two from the screen, smaller on a phone", () => {
    expect(focalWidthFor(1920, 2, false)).toBe(4096);
    expect(focalWidthFor(1920, 2, true)).toBe(2048);
    expect(focalWidthFor(100, 0.5, false)).toBe(512);
    expect(layerSize(layer("sky"), 512)).toEqual({ height: 32, width: 64 });
    expect(layerSize(layer("focal"), 2048)).toEqual({
      height: 1024,
      width: 2048,
    });
    expect(screenSize(100, 1, 512)).toEqual({ height: 180, width: 320 });
    expect(screenSize(1920, 2, 2048)).toEqual({ height: 1152, width: 2048 });
  });

  it("writes its shaders for WebGL 2 and WebGL 1, naming every uniform it sets", () => {
    for (const webgl2 of [true, false]) {
      const source = fragmentSource(webgl2);
      for (const name of uniformNames) expect(source).toContain(name);
      expect(vertexSource(webgl2)).toContain("a_position");
    }
    expect(fragmentSource(true)).toMatch(/^#version 300 es/u);
    expect(fragmentSource(false)).toContain("GL_EXT_shader_texture_lod");
  });
});

describe("the dissolve on the GPU", () => {
  it("is not built where a shader cannot be made, compiled or linked", () => {
    expect(buildProgram(fakeGl({ shaders: false }).gl, true)).toBeNull();
    expect(buildProgram(fakeGl({ compiles: false }).gl, true)).toBeNull();
    const unlinked = fakeGl({ links: false });
    expect(buildProgram(unlinked.gl, false)).toBeNull();
    expect(unlinked.calls).toContain("deleteProgram");
    expect(
      createGlCompositor(fakeGl({ compiles: false }).gl, false),
    ).toBeNull();
  });

  it("draws the five layers in one pass, on WebGL 1 or 2", () => {
    for (const webgl2 of [true, false]) {
      const { calls, gl } = fakeGl();
      const compositor = createGlCompositor(gl, webgl2);
      compositor?.draw(layers, frame);
      expect(compositor?.kind).toBe(webgl2 ? "webgl2" : "webgl");
      expect(calls.filter((call) => call === "texImage2D")).toHaveLength(5);
      expect(calls).toContain("drawArrays");
    }
  });
});

describe("the dissolve on a 2D canvas", () => {
  it("softens the focal layer round the eye where it has scratch canvases, and lays the layers plainly where it has none", () => {
    const screen = recording2d();
    Object.assign(screen.context, { canvas: { height: 540, width: 960 } });
    const scratch = () => {
      const { context } = recording2d();
      const canvas = fakeCanvas({ "2d": context }).canvas;
      return { canvas, context };
    };
    createCanvasCompositor(screen.context, scratch).draw(layers, frame);
    const soft = screen.painted.calls.filter(
      (call) => call === "drawImage",
    ).length;
    const plain = recording2d();
    Object.assign(plain.context, { canvas: { height: 540, width: 960 } });
    createCanvasCompositor(plain.context, () => null).draw(layers, {
      ...frame,
      motion: false,
    });
    expect(
      plain.painted.calls.filter((call) => call === "drawImage").length,
    ).toBeLessThan(soft);
  });
});
