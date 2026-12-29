import { MeshStandardMaterial, type Material } from "three";
import { describe, expect, it } from "vitest";

import { effects, track } from "../src/audio.ts";
import {
  aurora,
  frostIce,
  holo,
  pulse,
  spirit,
  standard,
  water,
} from "../src/view/models/shaders.ts";

const fakeShader = () => ({
  fragmentShader: "#include <common>\n#include <emissivemap_fragment>",
  uniforms: {},
  vertexShader:
    "#include <common>\n#include <begin_vertex>\n#include <project_vertex>",
});

describe("what things are finished in", () => {
  it("finish their materials in the shader: holo, spirit, pulse, ice, water and aurora", () => {
    for (const finish of [holo, spirit, frostIce, water, aurora]) {
      const material = new MeshStandardMaterial();
      finish(material);
      const shader = fakeShader();
      material.onBeforeCompile(shader as never, undefined as never);
      expect(shader.vertexShader).toContain("vWorldPos");
      expect(material.customProgramCacheKey()).not.toBe("");
    }
    const lamp = new MeshStandardMaterial();
    pulse(lamp, "test-lamp", 2, 0.3);
    lamp.onBeforeCompile(fakeShader() as never, undefined as never);
    expect(standard(lamp)).toBe(lamp);
    expect(standard({ type: "MeshBasicMaterial" } as Material)).toBeNull();
  });
});

describe("the sound", () => {
  it("is sixteen steps a voice, and has an effect for each moment the page plays", () => {
    for (const voice of track.voices) expect(voice.notes).toHaveLength(16);
    expect(Object.keys(effects).sort()).toEqual([
      "catch",
      "coinIn",
      "coinOut",
      "milestone",
      "miss",
      "start",
    ]);
  });
});
