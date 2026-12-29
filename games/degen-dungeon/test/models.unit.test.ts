import { Mesh, MeshStandardMaterial, type Material } from "three";
import { describe, expect, it } from "vitest";

import { effects, track } from "../src/audio.ts";
import {
  kept,
  loadModels,
  modelNames,
  modelOf,
  rigged,
} from "../src/view/models/load.ts";
import {
  cloth,
  finishHero,
  furLength,
  furShell,
} from "../src/view/models/fur.ts";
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

describe("Frost Run's heroes", () => {
  it("load from their packed text, stand at the height asked, and play their clips by what the hero does", async () => {
    const models = await loadModels();
    expect([...models.keys()].sort()).toEqual([...modelNames].sort());
    expect(modelOf.slice(0, 4)).toEqual([
      "hero-volt",
      "hero-nib",
      "hero-lumen",
      "hero-hrimm",
    ]);
    // Every hero wears a model now, Bit too; the ones made for this game have fur in shells and cloth with a sheen.
    expect(modelOf.every((name) => name !== null && models.has(name))).toBe(
      true,
    );
    expect(kept().size).toBe(0);
    const rally = models.get("hero-rally");
    if (rally === undefined) throw new Error("no Rally");
    expect(rally.clips.map(({ name }) => name)).toEqual([
      "Idle",
      "Run",
      "Hop",
      "Duck",
      "Hover",
      "Win",
      "Select",
    ]);
    const names: string[] = [];
    rally.scene.traverse((part) => names.push(part.name));
    expect(names.filter((name) => name.includes("-fur-"))).toHaveLength(8);
    const bull = rigged(rally, 1.9);
    bull.update(9, 0.1, false, null, "climb");
    bull.update(0, 0.1, false, "seat");
    const volt = models.get("hero-volt");
    if (volt === undefined) throw new Error("no Volt");
    expect(volt.clips.map(({ name }) => name)).toEqual(
      expect.arrayContaining(["Idle", "Run", "Win"]),
    );
    const one = rigged(volt, 1.7);
    one.update(0, 0.1, false);
    one.update(14, 0.1, false);
    one.update(0, 0.1, true);
    expect(one.root.children).toHaveLength(1);
    let meshes = 0;
    one.root.traverse((part) => {
      if (part instanceof Mesh) meshes += 1;
    });
    expect(meshes).toBeGreaterThan(0);
  }, 30_000);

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

describe("the realistic touch", () => {
  it("grows fur in shells that ride the skeleton, cut to strands, and makes cloth catch the light", () => {
    expect([furLength("fur_dip"), furLength("fur_omen")]).toEqual([0.026, 0]);
    const base = new MeshStandardMaterial({ color: "#336699" });
    base.name = "fur_chip";
    const shell = furShell(base, 0.5, 0.01);
    const shader = {
      fragmentShader:
        "#include <common>\n#include <clipping_planes_fragment>\n#include <color_fragment>",
      uniforms: {} as Record<string, unknown>,
      vertexShader:
        "#include <common>\n#include <begin_vertex>\n#include <skinning_vertex>",
    };
    shell.onBeforeCompile(shader as never, undefined as never);
    expect(shader.vertexShader).toContain("uFurLift");
    expect(shader.fragmentShader).toContain("discard");
    expect(shell.customProgramCacheKey()).toBe("degen-fur-shell");
    const fabric = cloth(base);
    expect([fabric.sheen, fabric.name]).toEqual([1, "fur_chip"]);
    // A model with nothing to grow is left as it was.
    const empty = new Mesh();
    finishHero(empty, null);
    expect(empty.children).toHaveLength(0);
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
