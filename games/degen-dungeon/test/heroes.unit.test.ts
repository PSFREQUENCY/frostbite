import { Mesh, SkinnedMesh, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { buildActor } from "../src/view/actor.ts";
import { characters } from "../src/view/heroes/characters.ts";
import { furShells, shells } from "../src/view/heroes/fur.ts";
import { actFor, rigged } from "../src/view/heroes/hero.ts";
import { modelOf } from "../src/view/heroes/load.ts";
import { furOf, shapeOf } from "../src/view/heroes/shape.ts";
import type { Way } from "../src/view/poses.ts";

const named = (root: Mesh["parent"], name: string): Vector3 => {
  const bone = root?.getObjectByName(name);
  if (bone === undefined) throw new Error(`no ${name}`);
  return bone.getWorldPosition(new Vector3());
};
const frame = 1 / 30;

describe("the sculpted heroes", () => {
  it("are eleven, each one skinned body with thousands of triangles, stood up to the height asked", () => {
    expect(new Set(modelOf).size).toBe(11);
    for (const name of modelOf) {
      const shape = shapeOf(name);
      expect((shape.index?.count ?? 0) / 3, name).toBeGreaterThan(5_000);
      const hero = rigged(name, 1.7);
      hero.update(0, frame, false);
      expect(hero.root.scale.x, name).toBeCloseTo(1.7 / characters[name].tall);
      expect(hero.hip, name).toBeGreaterThan(0.2);
      let skins = 0;
      hero.root.traverse((part) => {
        if (part instanceof SkinnedMesh) skins += 1;
      });
      expect(skins, name).toBeGreaterThan(0);
    }
  });

  it("grow fur in shells only where they have a coat: the bull's arms, never the robot", () => {
    const bull = rigged("rally", 1.9);
    let coats = 0;
    bull.root.traverse((part) => {
      if (part.name.includes("fur")) coats += 1;
    });
    expect(coats).toBeGreaterThanOrEqual(shells);
    expect(furOf("bit")).toBeNull();
    expect(furOf("rally")).not.toBeNull();
    expect(furShells).toBeTypeOf("function");
  });

  it("run with feet that stay where they fall", () => {
    const hero = rigged("dip", 1.8);
    let held = 0;
    let before: Vector3 | null = null;
    for (let k = 0; k < 90; k += 1) {
      hero.root.position.z = k * 0.1;
      hero.update(10, frame, false);
      hero.root.updateMatrixWorld(true);
      const foot = named(hero.root, "foot.L");
      if (k > 30 && before !== null && Math.abs(foot.z - before.z) < 0.012)
        held += 1;
      before = foot;
    }
    expect(held).toBeGreaterThan(10);
  });

  it("do what their way asks of them", () => {
    const cases: readonly (readonly [
      Way,
      number,
      boolean,
      boolean,
      unknown,
    ])[] = [
      ["upright", -1, false, false, null],
      ["upright", 0.3, false, false, "hop"],
      ["upright", -1, true, false, "win"],
      ["fly", -1, false, false, "hover"],
      ["crouch", -1, false, false, "duck"],
      ["crawl", -1, false, false, null],
      ["crawl", -1, false, true, "duck"],
      ["climb", 0.3, false, false, null],
      ["sit", -1, false, false, null],
    ];
    for (const [way, air, cheering, quad, act] of cases)
      expect(actFor(way, air, cheering, quad), way).toBe(act);
  });

  it("sit, climb, hang, crawl, fly, jump, cheer and stand about, on two legs or four, without a bone out of place", () => {
    for (const hero of [0, 5]) {
      const actor = buildActor(hero);
      const run = (
        way: Way,
        seat: "saddle" | "seat" | null = null,
        air = -1,
        cheer = false,
      ): number => {
        actor.seat(seat);
        for (let k = 0; k < 12; k += 1)
          actor.move(6, k * frame, frame, false, cheer, way, air);
        actor.root.updateMatrixWorld(true);
        return named(actor.root, "head").y;
      };
      const tall = run("upright");
      expect(tall).toBeGreaterThan(0.5);
      expect(run("crawl")).toBeLessThan(tall);
      for (const way of ["climb", "hang", "fly", "crouch"] as const)
        expect(run(way)).toBeGreaterThan(0.1);
      expect(run("upright", "seat")).toBeLessThan(tall + 0.4);
      expect(run("upright", "saddle")).toBeGreaterThan(0.1);
      expect(run("upright", null, 0.3)).toBeGreaterThan(0.1);
      expect(run("upright", null, -1, true)).toBeGreaterThan(0.1);
      actor.seat(null);
      // Left alone long enough to get up to something, and back.
      for (let k = 0; k < 500; k += 1)
        actor.move(0, 20 + k * frame, frame, false, false);
      actor.root.updateMatrixWorld(true);
      expect(named(actor.root, "head").toArray().every(Number.isFinite)).toBe(
        true,
      );
    }
  });
});
