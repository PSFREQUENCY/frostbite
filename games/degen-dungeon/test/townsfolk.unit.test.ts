// @vitest-environment jsdom
import { Scene, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { buildCharacter } from "../src/view/people/body/character.ts";
import { personIds } from "../src/view/people/town.ts";
import { closeBy, createTownsfolk, personAt } from "../src/view/townsfolk.ts";

const settle = (ms = 30): Promise<void> =>
  new Promise((done) => setTimeout(done, ms));

describe("Nakasato's townspeople", () => {
  it("are made whole, stand on the ground, turn their heads to look, talk and wave", () => {
    const tone = { value: 1 };
    for (const id of personIds) {
      const one = buildCharacter(id, { detail: 0, hairAmount: 0.2, tone });
      one.place(2, -3, 0.5);
      const input = {
        dt: 1 / 30,
        expression: "calm" as const,
        ground: () => 0.4,
        lookAt: new Vector3(4, 1.6, 0),
        pose: null,
        poseArms: false,
        speed: 0,
        time: 0,
        turn: 0,
      };
      for (let k = 0; k < 30; k += 1) one.update({ ...input, time: k / 30 });
      const head = one.joint("head");
      expect(one.height, id).toBeGreaterThan(1.4);
      expect(head.y, id).toBeGreaterThan(1.6);
      expect(head.y, id).toBeLessThan(2.4);
      // The lowest a foot goes is the ground.
      expect(one.joint("ankleL").y, id).toBeGreaterThan(0.4);
      expect(one.joint("ankleL").y, id).toBeLessThan(0.6);
      const before = one.hand("R").y;
      for (let k = 0; k < 40; k += 1)
        one.update({
          ...input,
          moving: { name: "waveEasy" },
          time: 1 + k / 30,
        });
      expect(one.doing(), id).toBe("waveEasy");
      expect(
        one.hand("R").y > before + 0.15 || one.hand("L").y > before + 0.15,
        id,
      ).toBe(true);
      // Hands brought exactly where they go, after the pose: to a point, and holding something the right way up at the lips.
      const target = one.joint("chest").add(new Vector3(0.2, 0.1, 0.3));
      one.reach("R", target, new Vector3(1, -1, -1));
      expect(one.hand("R").distanceTo(target), id).toBeLessThan(0.12);
      const { ahead, at } = one.lips();
      expect(ahead.length()).toBeCloseTo(1);
      for (const side of ["L", "R"] as const)
        one.grasp(side, {
          at,
          fingers: new Vector3(0, -1, 0),
          held: new Vector3(0, -0.05, 0.03),
          palm: new Vector3(0, 0, 1),
          pole: new Vector3(side === "L" ? 1 : -1, -1, 0),
          thumb: new Vector3(0, 0, 1),
        });
      one.grasp("R", {
        at,
        held: new Vector3(0, -0.05, 0.03),
        pole: new Vector3(-1, -1, 0),
      });
      one.eat({ chews: 1, opens: 0.5 });
      one.eat();
      one.talk(0.7);
      one.dress(true);
      one.dress(false);
      one.update({ ...input, expression: "smile", time: 3 });
      let painted = false;
      one.pose({ expression: "smile", lookAt: null, pose: null }, () => {
        painted = true;
      });
      expect(painted).toBe(true);
    }
  });

  it("draw the nearest places as people, one of each at a time, Rosa at her own door, and wave as the hero comes up", async () => {
    const scene = new Scene();
    const folk = createTownsfolk(scene, { detail: 0, hair: 0.1 });
    expect(personAt("rosa")).toBe("rosa");
    expect(personIds).toContain(personAt("ador-glow"));
    const hero = { x: 0, y: 0, z: 0 };
    const near = [
      { id: "rosa", talking: false, x: 2, y: 0, z: 1 },
      { id: "far", talking: false, x: closeBy + 5, y: 0, z: 0 },
    ];
    // Until the picture of her face is read, the coarse figure stands in for her.
    expect(folk.show(near, hero, 0, 1 / 30).size).toBe(0);
    await settle();
    const claimed = folk.show(near, hero, 0, 1 / 30);
    expect([...claimed]).toEqual(["rosa"]);
    // Left alone past their wave, they get up to something, and are still there.
    for (let k = 1; k < 200; k += 1)
      expect(folk.show(near, hero, k / 30, 1 / 30).has("rosa")).toBe(true);
    folk.show(
      [{ ...near[0], talking: true } as (typeof near)[number]],
      hero,
      7,
      1 / 30,
    );
    folk.hide();
    expect(scene.children.every((child) => !child.visible)).toBe(true);
    // Several places that are the same person's: only the nearest is drawn as them; one new person is made a frame.
    const same = ["a", "b", "c", "d", "e", "f", "g"].map((id, k) => ({
      id,
      talking: false,
      x: 1 + k,
      y: 0,
      z: 0,
    }));
    const first = folk.show(same, hero, 8, 1 / 30);
    const later = folk.show(same, hero, 8.1, 1 / 30);
    expect(later.size).toBeGreaterThanOrEqual(first.size);
    expect(new Set([...later].map(personAt)).size).toBe(later.size);
  });

  it("never let go of whoever is nearest while their picture is on its way, however many are about", async () => {
    const folk = createTownsfolk(new Scene(), { detail: 0, hair: 0.1 });
    // One place for each of the townspeople, the first beside the hero.
    const places = new Map<string, string>();
    for (let k = 0; places.size < personIds.length && k < 4_000; k += 1) {
      const id = `place-${String(k)}`;
      if (!places.has(personAt(id))) places.set(personAt(id), id);
    }
    const all = [...places.values()].map((id, k) => ({
      id,
      talking: k === 0,
      x: 1 + k,
      y: 0,
      z: 0,
    }));
    expect(all.length).toBeGreaterThan(6);
    const hero = { x: 0, y: 0, z: 0 };
    // Many frames before any picture is read, as on a slow phone.
    for (let k = 0; k < 30; k += 1) folk.show(all, hero, k / 30, 1 / 30);
    await settle();
    const claimed = folk.show(all, hero, 1, 1 / 30);
    expect([...claimed].sort()).toEqual(
      all
        .slice(0, 6)
        .map(({ id }) => id)
        .sort(),
    );
  });
});

describe("the townspeople's materials", () => {
  it("weave their own light into every shader they are compiled with, each with a key of its own", () => {
    const one = buildCharacter("kojo", {
      detail: 0,
      hairAmount: 0.3,
      tone: { fade: { value: 1 }, value: 1 },
    });
    const keys = new Set<string>();
    let compiled = 0;
    one.root.traverse((part) => {
      const material = (part as { material?: unknown }).material;
      for (const each of Array.isArray(material) ? material : [material]) {
        const stuff = each as
          | {
              customProgramCacheKey?: () => string;
              onBeforeCompile?: (shader: unknown, renderer: unknown) => void;
            }
          | undefined;
        if (stuff?.onBeforeCompile === undefined) continue;
        const shader = {
          fragmentShader:
            "#include <common>\nvoid main() {\n#include <color_fragment>\n#include <normal_fragment_maps>\n#include <emissivemap_fragment>\n#include <dithering_fragment>\n}",
          uniforms: {} as Record<string, unknown>,
          vertexShader:
            "#include <common>\nvoid main() {\n#include <begin_vertex>\n}",
        };
        stuff.onBeforeCompile(shader, null);
        keys.add(stuff.customProgramCacheKey?.() ?? "");
        compiled += 1;
        expect(shader.fragmentShader).not.toBe("");
      }
    });
    expect(compiled).toBeGreaterThan(8);
    expect(keys.size).toBeGreaterThan(4);
  });
});
