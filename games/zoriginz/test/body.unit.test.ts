import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import {
  ageOf,
  lookOf,
  wandererLook,
  type HairStyle,
  type Look,
} from "../src/view/body/look.ts";
import { createBody } from "../src/view/body/build.ts";
import { faces, type Expression } from "../src/view/body/faces.ts";
import {
  compile,
  contribution,
  fieldAt,
  grown,
  settle,
  slopeAt,
} from "../src/view/body/field.ts";
import { reach } from "../src/view/body/ik.ts";
import { createAnimator } from "../src/view/body/motion.ts";
import { boxOf, extract, sample } from "../src/view/body/nets.ts";
import { poses, type PoseName } from "../src/view/body/poses.ts";
import { ball, capsule, ellipsoid, threshold } from "../src/view/body/shape.ts";
import { begin } from "./support/worlds.ts";

const styles: readonly HairStyle[] = [
  "afro",
  "bald",
  "bun",
  "crop",
  "locs",
  "puffs",
  "wrap",
];
const people = begin().known[0]?.people ?? [];

describe("the clay a body is melted from", () => {
  const options = { bones: [["pelvis", 1] as const], region: "skin" as const };
  const one = compile(ball(new Vector3(0, 1, 0), 0.1, options));
  const rod = compile(
    capsule(new Vector3(-0.1, 0, 0), new Vector3(0.1, 0, 0), 0.05, options),
  );
  const egg = compile(
    ellipsoid(
      new Vector3(0, 0, 0),
      new Vector3(0.1, 0.2, 0.1),
      options,
      new Quaternion(),
    ),
  );
  const hole = compile(
    ball(new Vector3(0, 1, 0), 0.05, { ...options, negative: true }),
  );

  it("adds the most at an element's heart and nothing past its reach, and a negative element takes away", () => {
    expect(contribution(one, 0, 1, 0)).toBeGreaterThan(threshold);
    expect(contribution(one, 0, 2, 0)).toBe(0);
    expect(contribution(rod, 0.08, 0, 0)).toBeCloseTo(
      contribution(rod, -0.08, 0, 0),
    );
    expect(contribution(egg, 0, 0.15, 0)).toBeGreaterThan(
      contribution(egg, 0.15, 0, 0),
    );
    expect(contribution(hole, 0, 1, 0)).toBeLessThan(0);
    expect(fieldAt([one], 0, 1, 0)).toBeGreaterThan(0);
    expect(fieldAt([one], 5, 5, 5)).toBe(-threshold);
    expect(fieldAt([one, hole], 0, 1, 0)).toBeLessThan(fieldAt([one], 0, 1, 0));
  });

  it("slopes inward, settles a point onto the skin, and leaves a point it cannot settle where it was", () => {
    const outside = new Vector3(0.2, 1, 0);
    expect(slopeAt([one], new Vector3(0.05, 1, 0)).x).toBeLessThan(0);
    const settled = settle([one], new Vector3(0.09, 1, 0), 6, 0.1);
    expect(
      Math.abs(fieldAt([one], settled.x, settled.y, settled.z)),
    ).toBeLessThan(0.05);
    expect(settle([one], outside.clone(), 2, 0.5)).toEqual(outside);
    expect(settle([one], new Vector3(0.0, 1.06, 0), 4, 0.0001)).toEqual(
      new Vector3(0, 1.06, 0),
    );
  });

  it("grows by build: an element meant only for a feminine build joins only that build", () => {
    const shared = ball(new Vector3(), 0.1, {
      ...options,
      grow: { broad: 0.5, feminine: 0 },
    });
    const feminineOnly = ball(new Vector3(), 0.1, {
      ...options,
      only: "feminine",
    });
    expect(
      grown([shared, feminineOnly], { broad: 1, feminine: 0 }),
    ).toHaveLength(1);
    expect(
      grown([shared, feminineOnly], { broad: 0, feminine: 1 }),
    ).toHaveLength(2);
    expect(
      grown([shared], { broad: 1, feminine: 0 })[0]?.radius,
    ).toBeGreaterThan(shared.radius);
  });

  it("is meshed by surface nets into a closed skin, within a box that can be clipped", () => {
    expect(boxOf([one]).min[1]).toBeLessThan(1);
    expect(boxOf([one], { min: [-Infinity, 1, -Infinity] }).min[1]).toBe(1);
    expect(boxOf([one], { max: [Infinity, 1, Infinity] }).max[1]).toBe(1);
    const net = extract(sample([one], boxOf([one]), 0.02));
    expect(net.positions.length).toBeGreaterThan(30);
    expect(net.triangles.length % 3).toBe(0);
    const empty = extract(
      sample([one], { max: [9, 9, 9], min: [8, 8, 8] }, 0.5),
    );
    expect(empty).toEqual({ positions: [], triangles: [] });
  });
});

describe("a person's look", () => {
  it("comes from the seed, their role and their age, the same every time", () => {
    for (const person of people) {
      const look = lookOf(7, person, 0);
      expect(look).toEqual(lookOf(7, person, 0));
      expect(look.age).toBe(ageOf(person, 0));
    }
    const ansel = people[3];
    if (ansel === undefined) throw new Error("no Ansel");
    expect(ageOf(ansel, 0)).toBe("child");
    expect(ageOf(ansel, 52 * 60)).toBe("child");
    const grown = { ...ansel, role: "farmer" as const };
    expect([0, 52 * 10, 52 * 60].map((week) => ageOf(grown, week))).toEqual([
      "child",
      "adult",
      "elder",
    ]);
    expect(
      new Set(people.map((person) => lookOf(3, person, 52 * 50).hair)).size,
    ).toBeGreaterThan(1);
    expect(wandererLook(1, 1).cape).toBe("#7a3b2a");
    expect(wandererLook(1, 2)).not.toEqual(wandererLook(1, 1));
  });
});

describe("a body", () => {
  const base = wandererLook(9, 1);
  const looks: Look[] = styles.map((hair, index) => ({
    ...base,
    apron: index % 2 === 0 ? "#6b5a3a" : null,
    beard: index % 3 === 0,
    broad: index / 3 - 1,
    cape: index === 1 ? null : base.cape,
    feminine: index % 2,
    hair,
    robe: index % 3 === 1 ? "#3a4a6b" : null,
  }));

  it("is built for every hair style, build and dress, sharp near and plain far, and let go of", () => {
    for (const [index, look] of [
      ...looks,
      { ...base, age: "child" as const },
      { ...base, age: "elder" as const },
      { ...base, apron: null, cape: null, robe: null },
    ].entries()) {
      const body = createBody(look, 40 + index, index);
      expect(body.bones).toHaveLength(66);
      // Cloth is drawn only for one who wears some.
      expect(body.pieces.parent === body.group).toBe(
        look.apron !== null || look.cape !== null || look.robe !== null,
      );
      expect(body.mesh.morphTargetInfluences?.length ?? 0).toBe(
        look.age === "child" ? 0 : 2,
      );
      body.detail(true);
      body.detail(false);
      body.hair.update(1 / 60, 0.3, 0.1);
      body.dispose();
    }
  });

  it("moves through every pose and face, walking, running, turning, looking and speaking, with feet on rough ground", () => {
    const body = createBody(looks[5] ?? base, 3, 1);
    const child = createBody({ ...base, age: "child" }, 4, 2);
    const names = Object.keys(poses) as PoseName[];
    const moods = Object.keys(faces) as Expression[];
    for (const who of [body, child]) {
      const animator = createAnimator(who, 11);
      const position = new Vector3();
      let heading = 0;
      for (let step = 0; step < 240; step += 1) {
        const moving = step % 80 < 40;
        position.x += moving ? (step % 160 < 80 ? 0.01 : 0.06) : 0;
        heading += step % 60 < 10 ? 0.08 : 0;
        animator.update({
          dt: step === 0 ? 0 : 1 / 60,
          ground: (x, z) => Math.sin(x * 3) * 0.1 + z * 0.05,
          heading,
          look:
            step % 50 < 25
              ? new Vector3(Math.cos(step), 1.6, -2 + (step % 7))
              : null,
          mood: moods[step % moods.length] ?? "calm",
          pose: moving
            ? null
            : (names[Math.floor(step / 3) % names.length] ?? null),
          position,
          speaking: step % 4 < 2,
        });
      }
      expect(animator.speed()).toBeGreaterThanOrEqual(0);
    }
    expect(Object.keys(poses)).toHaveLength(19);
    expect(Object.keys(faces)).toHaveLength(7);
  });

  it("reaches with two bones toward what is in reach, and straightens toward what is not", () => {
    const body = createBody(base, 5, 0);
    const [shoulder, elbow, wrist] = ["shoulderL", "elbowL", "wristL"].map(
      (name) => body.bones.find((bone) => bone.name === name),
    );
    if (shoulder === undefined || elbow === undefined || wrist === undefined)
      throw new Error("no arm");
    body.group.updateMatrixWorld(true);
    const hand = wrist.getWorldPosition(new Vector3());
    for (const target of [
      hand.clone().add(new Vector3(0, 0.1, 0.1)),
      hand.clone().add(new Vector3(3, 0, 0)),
    ]) {
      reach(shoulder, elbow, wrist, target, -1, 0.2);
      body.group.updateMatrixWorld(true);
      expect(
        wrist.getWorldPosition(new Vector3()).distanceTo(hand),
      ).toBeGreaterThan(0);
    }
  });
});
