import {
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  type MeshStandardMaterial,
  Vector3,
} from "three";
import { describe, expect, it } from "vitest";

import { createLoft, superellipse } from "../src/view/loft.ts";
import { buildMoonTower } from "../src/view/moon-tower.ts";
import { buildSkyDome } from "../src/view/sky-dome.ts";
import { bridges, buildSkyline } from "../src/view/skyline.ts";
import { buildTower, towerOf, type Design } from "../src/view/tower-designs.ts";
import { buildPark } from "../src/view/ground/grass.ts";
import { earthen } from "../src/view/ground/earth.ts";
import { buildSea, surface } from "../src/view/ground/sea.ts";

const lofts = () => ({
  glass: createLoft(),
  neon: createLoft(),
  shell: createLoft(),
});
const count = (loft: ReturnType<typeof createLoft>): number =>
  loft.geometry().getAttribute("position").count;

describe("the skyline", () => {
  it("puts a tower on every lot with a core, of five designs, the crowned ones flat-topped, the tall ones in The Exchange", () => {
    const exchange = towerOf(4, 0);
    expect(exchange?.height).toBeGreaterThan(80);
    expect(towerOf(4, 1)).toBeNull();
    expect(towerOf(2, 0)).toBeNull();
    const designs = new Set<Design>();
    for (let borough = 0; borough < 9; borough += 1)
      for (let corner = 0; corner < 4; corner += 1) {
        const tower = towerOf(borough, corner);
        if (tower === null) continue;
        designs.add(tower.design);
        if (corner === 0) expect(tower.design).not.toBe("blade");
      }
    expect(designs.size).toBeGreaterThan(2);
  });

  it("sweeps each design in glass, shell and neon, and keeps it on its footprint below the low roofs", () => {
    for (const design of ["blade", "pods", "sail", "twist", "waist"] as const)
      for (const height of [24, 90]) {
        const into = lofts();
        buildTower(
          { design, height, x: 100, z: 100 },
          into,
          "#ffffff",
          "#ff3df2",
          design === "sail" ? 0.7 : 0.2,
        );
        const glass = into.glass.geometry();
        expect(count(into.glass)).toBeGreaterThan(100);
        expect(count(into.neon)).toBeGreaterThan(0);
        glass.computeBoundingBox();
        expect(glass.boundingBox?.max.y).toBeGreaterThanOrEqual(height);
        // Low down, within the footprint the rules keep clear (eight metres from the middle).
        const spots = glass.getAttribute("position");
        for (let k = 0; k < spots.count; k += 1)
          if (spots.getY(k) < 5)
            expect(
              Math.hypot(spots.getX(k) - 100, spots.getZ(k) - 100),
            ).toBeLessThan(11.2);
      }
  });

  it("arches glass bridges between towers, and lights up at night", () => {
    const into = lofts();
    expect(bridges(4, into, 0.5)).toBe(1);
    expect(bridges(2, into, 0.5)).toBe(0);
    expect(count(into.glass)).toBeGreaterThan(0);
    const skyline = buildSkyline();
    expect(skyline.root.children.map(({ name }) => name)).toEqual([
      "tower-glass",
      "tower-shell",
      "tower-neon",
      "many-helideck",
    ]);
    skyline.night(1);
    const [glass] = skyline.root.children;
    if (!(glass instanceof Mesh)) throw new Error("no glass");
    expect(
      (glass.material as MeshStandardMaterial).emissiveIntensity,
    ).toBeCloseTo(1.2);
  });

  it("lofts surfaces facing out, ribbons on them, caps and tubes", () => {
    const loft = createLoft();
    const round = superellipse(5, 5, 2);
    const levels = [0, 10].map((y) => ({ ox: 0, oz: 0, scale: 1, turn: 0, y }));
    loft.sweep(0, 0, round, levels, "#ffffff", 4, 4, 16);
    const normals = loft.geometry().getAttribute("normal");
    const spots = loft.geometry().getAttribute("position");
    for (let k = 0; k < spots.count; k += 1)
      expect(
        new Vector3(normals.getX(k), 0, normals.getZ(k)).dot(
          new Vector3(spots.getX(k), 0, spots.getZ(k)),
        ),
      ).toBeGreaterThan(0);
    loft.ribbon(0, 0, round, levels, () => 1, 1, 0.2, "#ffffff");
    loft.cap(
      0,
      0,
      round,
      levels[1] ?? levels[0] ?? { ox: 0, oz: 0, scale: 1, turn: 0, y: 0 },
      true,
      "#ffffff",
    );
    loft.cap(
      0,
      0,
      round,
      levels[0] ?? { ox: 0, oz: 0, scale: 1, turn: 0, y: 0 },
      false,
      "#ffffff",
    );
    loft.tube(
      [new Vector3(0, 5, 0), new Vector3(10, 7, 0), new Vector3(20, 5, 0)],
      1,
      "#ffffff",
      1,
      1,
    );
    expect(loft.geometry().index?.count).toBeGreaterThan(200);
    expect(superellipse(4, 2, 4)(Math.PI / 2)[1]).toBeCloseTo(2);
  });

  it("raises Moon Tower in three twisting lobes with a halo for the moon, under a sky that deepens overhead", () => {
    const tower = buildMoonTower();
    expect(tower.getObjectByName("moon-halo")?.position.y).toBeCloseTo(73.7);
    expect(tower.children.length).toBe(4);
    const dome = buildSkyDome();
    dome.set(
      new Color("#336699"),
      new Color("#ffffff"),
      new Vector3(0, 1, 0),
      5,
      6,
      1,
    );
    expect(dome.root.position.toArray()).toEqual([5, 0, 6]);
  });

  it("grows parks of trees and grass round a pond, clear of it, and lays the sea and the hills' earth", () => {
    const park = buildPark({
      pond: [0, 0, 10],
      round: true,
      size: 40,
      trees: 9,
      x: 100,
      z: 50,
    });
    const trees = park.getObjectByName("many-tree");
    const tufts = park.getObjectByName("many-tuft")?.children[0];
    expect(trees?.children).toHaveLength(2);
    if (!(tufts instanceof InstancedMesh)) throw new Error("no grass");
    expect(tufts.count).toBeGreaterThan(100);
    const at = new Matrix4();
    for (let k = 0; k < tufts.count; k += 1) {
      tufts.getMatrixAt(k, at);
      const gap = Math.hypot(
        (at.elements[12] ?? 0) - 100,
        (at.elements[14] ?? 0) - 50,
      );
      expect(gap).toBeGreaterThan(5);
    }
    expect(
      buildPark({ round: false, size: 20, trees: 0, x: 0, z: 0 }).children,
    ).toHaveLength(3);
    expect(buildSea().position.y).toBe(surface);
    expect([earthen("hill").vertexColors, earthen().vertexColors]).toEqual([
      true,
      false,
    ]);
  });
});
