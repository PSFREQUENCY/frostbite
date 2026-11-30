import { PerspectiveCamera, Vector2, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import {
  createRig,
  damp,
  poseFor,
  type Intent,
} from "../src/view/camera/rig.ts";
import { pick } from "../src/view/pick.ts";
import { createWalker } from "../src/view/walker.ts";

const flat = (): number => 0;
const run = (
  walker: ReturnType<typeof createWalker>,
  frames: number,
  push = { x: 0, z: 0 },
  fast = false,
  walls: { r: number; x: number; z: number }[] = [],
) => {
  for (let frame = 0; frame < frames; frame += 1)
    walker.update(1 / 60, push, fast, flat, walls);
};

describe("the wanderer walking freely", () => {
  it("walks to a point and stops short of it, unless the hands take over", () => {
    const walker = createWalker();
    walker.walkTo(new Vector3(0, 0, 2), 0.3);
    expect(walker.walking()).toBe(true);
    run(walker, 400);
    expect(walker.walking()).toBe(false);
    expect(walker.position.z).toBeLessThan(2.4);
    walker.walkTo(new Vector3(4, 0, 2));
    run(walker, 1, { x: 1, z: 0 });
    expect(walker.walking()).toBe(false);
    walker.walkTo(null);
    expect(walker.walking()).toBe(false);
  });

  it("runs faster than it walks, turns toward where it is pushed, and is pushed aside by walls", () => {
    const walking = createWalker();
    const running = createWalker();
    run(walking, 60, { x: 0, z: -1 });
    run(running, 60, { x: 0, z: -1 }, true);
    expect(running.speed()).toBeGreaterThan(walking.speed());
    expect(Math.abs(walking.heading())).toBeCloseTo(Math.PI, 1);
    const blocked = createWalker();
    blocked.set(0, 0, 0);
    run(blocked, 120, { x: 0, z: 1 }, false, [{ r: 1, x: 0, z: 2 }]);
    expect(
      blocked.position.distanceTo(new Vector3(0, 0, 2)),
    ).toBeGreaterThanOrEqual(1.34);
  });

  it("crosses each of its chunk's eight edges, and moves with the scene when it is rebased", () => {
    const walker = createWalker();
    expect(walker.crossing()).toBeNull();
    const seen = new Set<number | null>();
    for (const [x, z] of [
      [-1, -1],
      [0, -1],
      [1, -1],
      [1, 0],
      [1, 1],
      [0, 1],
      [-1, 1],
      [-1, 0],
    ] as const) {
      walker.position.set(x * 500, 0, z * 500);
      seen.add(walker.crossing());
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    walker.set(900, -900);
    expect(walker.crossing()).toBeNull();
    const before = walker.position.x;
    walker.walkTo(new Vector3(1, 0, 1));
    walker.rebase(10, 0);
    expect(walker.walking()).toBe(false);
    expect(walker.position.x).toBe(before - 10);
    walker.rebase(-10, 0);
    expect(walker.position.x).toBe(before);
  });
});

describe("a point of the screen in the scene", () => {
  const camera = new PerspectiveCamera(50, 16 / 9, 0.1, 500);
  camera.position.set(0, 1.6, 8);
  camera.lookAt(0, 1, 0);
  camera.updateMatrixWorld(true);
  const centre = new Vector2(0, 0);

  it("lands on the nearest person, a work, the ground or the sky", () => {
    const person = { height: 1.7, id: 3, position: new Vector3(0, 0, 0) };
    expect(pick(camera, centre, [person], [], flat).hit).toEqual({
      id: 3,
      kind: "person",
    });
    const work = { index: 2, r: 1.5, top: 4, x: 0, z: 0 };
    expect(pick(camera, centre, [], [work], flat).hit).toEqual({
      index: 2,
      kind: "work",
    });
    const ground = pick(camera, new Vector2(0, -0.8), [], [], flat);
    expect(ground.hit).toEqual({ kind: "ground" });
    expect(ground.point?.y).toBeCloseTo(0, 1);
    expect(pick(camera, new Vector2(0, 0.9), [], [], flat)).toEqual({
      hit: { kind: "sky" },
      point: null,
    });
  });
});

describe("the camera", () => {
  const subject = { heading: 0, position: new Vector3(), speed: 1 };
  const target = new Vector3(2, 0, 2);
  const intents: Intent[] = [
    { kind: "follow" },
    { kind: "converse", other: new Vector3(1, 0, 1) },
    { centre: new Vector3(0, 0, 3), kind: "group", spread: 4 },
    { kind: "climb", wall: new Vector3(0, 0, 5) },
    ...(["arrival", "summit", "tunnel", "wheel"] as const).map((shot) => ({
      kind: "moment" as const,
      shot,
      since: 0,
      target,
    })),
  ];

  it("frames each intent, eases toward it without overshooting, and pulls in when something stands between", () => {
    for (const intent of intents) {
      const pose = poseFor(
        subject,
        intent,
        0,
        0.3,
        6,
        1.5,
        new Vector3(0, 3, -6),
      );
      expect(pose.fov).toBeGreaterThan(20);
      expect(pose.at.distanceTo(pose.look)).toBeGreaterThan(0.5);
    }
    const velocity = { v: 0 };
    let value = 0;
    for (let step = 0; step < 200; step += 1)
      value = damp(value, 10, velocity, 0.3, 1 / 60);
    expect(value).toBeCloseTo(10, 1);
    expect(damp(5, 5, { v: 0 }, 0, 0)).toBe(5);
    const rig = createRig(16 / 9);
    rig.orbit(0.5, 0.2);
    rig.zoom(0.5);
    rig.zoom(-3);
    for (const [index, intent] of intents.entries())
      for (let frame = 0; frame < 20; frame += 1)
        rig.update(
          1 / 60,
          subject,
          intent,
          index + frame / 60,
          () => (frame % 2 === 0 ? 0.5 : 1),
          (x) => (x > 3 ? 2 : 0),
        );
    expect(rig.fov()).toBeGreaterThan(20);
    expect(rig.focus().range).toBeGreaterThan(0);
  });
});
