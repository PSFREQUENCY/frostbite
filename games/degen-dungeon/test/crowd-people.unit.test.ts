import {
  Color,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type ShaderMaterial,
} from "three";
import { describe, expect, it } from "vitest";

import { crowdMoves, doingOf, gather } from "../src/view/crowd-people.ts";
import { folk, kindOfWho } from "../src/view/folk.ts";
import { personOf } from "../src/view/people/body/people.ts";
import { createCompany } from "../src/view/people/crowd/company.ts";
import { close, figureOf, tufts } from "../src/view/people/crowd/figures.ts";
import { onBeat } from "../src/view/people/crowd/numbers.ts";
import {
  danceJoint,
  jointNames,
  stepsOf,
} from "../src/view/people/crowd/steps.ts";
import { slow } from "./support/slow.ts";

describe("the crowd as people", () => {
  it("dances what the gathering calls for, on the beat, the two sides in their own dances, and the frozen hold still", () => {
    expect(doingOf("riot", 3, 0, false, true)).toEqual({
      at: 0,
      move: "standEasy",
    });
    expect(doingOf("riot", 1, 0, false, false).move).toBe("stamp");
    expect(doingOf("riot", 1, 0, true, false).move).toBe("cheer");
    // The next number, eight bars on; and a row behind is a breath behind.
    expect(doingOf("riot", 8, 0, false, false).move).toBe("jacks");
    expect(doingOf("riot", 8, 1, false, false).move).toBe("stamp");
    expect(doingOf("party", 0, 2, false, false)).toEqual({
      at: 0,
      move: "groove",
    });
    expect(doingOf("parade", 1, 0, true, false).move).toBe("waveGlad");
    expect(doingOf("party", 16, 0, true, false).move).toBe("twists");
    expect(crowdMoves).toContain("standEasy");
    expect(new Set(crowdMoves).size).toBe(crowdMoves.length);
    // A bar of a movement takes a whole number of beats.
    const sped = onBeat("cheer", 2);
    expect(sped).toBeGreaterThan(0.5);
    expect(sped).toBeLessThan(2);
  });

  it("writes every moment of every movement in one picture and finds its row; fingers go with their hands", () => {
    const steps = stepsOf(personOf("ama"), ["cheer", "hop"]);
    const { height, width } = steps.picture.image;
    expect(width).toBe(jointNames.length * 3);
    expect(steps.row("cheer", 0)).toBe(0);
    expect(steps.row("hop", 0)).toBeGreaterThan(steps.row("cheer", 2.4));
    expect(steps.row("hop", -0.1)).toBeLessThan(height);
    expect(steps.row("whirl", 1)).toBe(0);
    expect(danceJoint("indexL1")).toBe(jointNames.indexOf("wristL"));
    expect(danceJoint("thumbR2")).toBe(jointNames.indexOf("wristR"));
    expect(danceJoint("jaw")).toBe(jointNames.indexOf("head"));
    expect(danceJoint("head")).toBe(jointNames.indexOf("head"));
  });

  it("makes a figure of one piece, coarser further off, with hair on the head", () => {
    const fine = figureOf(personOf("rosa"), { cell: 0.03 });
    const coarse = figureOf(personOf("rosa"), {
      add: [
        ...close(personOf("rosa")),
        ...tufts(personOf("rosa"), { long: 5 }),
      ],
      cell: 0.08,
      face: 0.03,
    });
    expect(coarse.index?.count ?? 0).toBeLessThan(
      (fine.index?.count ?? 0) * 1.5,
    );
    for (const name of ["position", "normal", "bone", "much", "tint"])
      expect(coarse.getAttribute(name)).toBeDefined();
    // Hair is the hair's colour; only the top takes each one's own.
    const tint = coarse.getAttribute("tint");
    const dyed = Array.from({ length: tint.count }, (_, k) =>
      tint.getW(k),
    ).filter((w) => w > 0).length;
    expect(dyed).toBeGreaterThan(0);
    expect(dyed).toBeLessThan(tint.count / 2);
    expect(tufts(personOf("ama")).length).toBe(120);
  });

  it("draws a whole crowd in one call a kind, each where they are put, in their own colour, as many as are shown", () => {
    const company = createCompany(
      [
        {
          figure: figureOf(personOf("kojo"), { cell: 0.1 }),
          most: 5,
          packed: personOf("kojo"),
        },
        null,
      ],
      ["cheer"],
    );
    expect([company.room(0), company.room(1)]).toEqual([5, 0]);
    // Nobody of a kind that is not made yet.
    company.put(1, 0, new Matrix4(), 1, { at: 0, move: "cheer" }, "#ffffff");
    company.show([1, 1]);
    company.settle();
    company.bring(1, {
      figure: figureOf(personOf("dayo"), { cell: 0.1 }),
      most: 5,
      packed: personOf("dayo"),
    });
    const meshes = company.group.children.filter(
      (child) => child instanceof InstancedMesh,
    );
    expect(meshes.map(({ name }) => name)).toEqual(["company-0", "company-1"]);
    company.put(
      1,
      1,
      new Matrix4().makeTranslation(4, 0, 2),
      0.5,
      { at: 1, move: "cheer" },
      "#ff0000",
    );
    company.put(0, 99, new Matrix4(), 1, { at: 0, move: "cheer" }, "#ffffff");
    company.settle();
    const [, second] = meshes;
    if (second === undefined) throw new Error("no second kind");
    const placed = new Matrix4();
    second.getMatrixAt(1, placed);
    expect(new Vector3().setFromMatrixPosition(placed).toArray()).toEqual([
      4, 0, 2,
    ]);
    expect(second.geometry.getAttribute("shown").getX(1)).toBe(0.5);
    expect(second.geometry.getAttribute("own").getX(1)).toBeCloseTo(1);
    company.show([2, 1]);
    expect(meshes.map(({ count }) => count)).toEqual([2, 1]);
    company.show([99, 99]);
    expect(meshes.map(({ count }) => count)).toEqual([5, 5]);
    company.light("#ffffff", "#000000", "#101010", new Vector3(0, 1, 0));
    const uniforms = (meshes[0]?.material as ShaderMaterial).uniforms;
    expect((uniforms.uSky?.value as Color).getHexString()).toBe("000000");
    expect((uniforms.uSunWay?.value as Vector3).y).toBe(1);
  });

  it(
    "stands each of the crowd where they are put, facing their way, square to a slope they ride, a little taller or shorter",
    () => {
      const eye = new Vector3(100, 0, 100);
      const crowd = gather(8, eye);
      for (let k = 0; k < folk.length; k += 1) crowd.settle();
      // Two Amas (any hundred numbers in a row are the city, in a mixed order).
      const amas = Array.from({ length: 100 }, (_, who) => who).filter(
        (who) => folk[kindOfWho(who)] === "ama",
      );
      const doing = { at: 0, move: "stamp" as const };
      crowd.add(amas[0] ?? 0, 1, 0, 2, Math.PI / 2, 1.05, "#5beac6", doing);
      crowd.add(
        amas[1] ?? 0,
        3,
        0.2,
        4,
        0,
        1,
        "#ff5d5d",
        { at: 0, move: "cheer" },
        new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 1.4),
      );
      // Whatever they hold is in their hand, where they stand: up, cheering.
      const hand = crowd.hand("R", new Vector3());
      expect(Math.hypot(hand.x - 3, hand.z - 4)).toBeLessThan(2.4);
      crowd.settle();
      const first = crowd.company.group.getObjectByName("company-0");
      if (!(first instanceof InstancedMesh)) throw new Error("no crowd");
      expect(first.count).toBe(2);
      const matrix = new Matrix4();
      first.getMatrixAt(0, matrix);
      const scale = new Vector3();
      matrix.decompose(new Vector3(), new Quaternion(), scale);
      expect(scale.y).toBeCloseTo(1.05);
      expect(new Vector3(0, 0, 1).transformDirection(matrix).x).toBeCloseTo(1);
      first.getMatrixAt(1, matrix);
      expect(new Vector3(0, 1, 0).transformDirection(matrix).y).toBeLessThan(
        0.3,
      );
      // Right in front of the camera they are the finer make of themselves; and there is only room for so many.
      crowd.add(amas[0] ?? 0, 100, 0, 101, 0, 1, "#5beac6", doing);
      for (let k = 0; k < 20; k += 1)
        crowd.add(k, 5, 0, 5, 0, 1, "#5beac6", doing);
      crowd.settle();
      const feet = crowd.company.group.getObjectByName("crowd-feet");
      expect(feet instanceof InstancedMesh ? feet.count : 0).toBeLessThan(9);
    },
    slow,
  );
});
