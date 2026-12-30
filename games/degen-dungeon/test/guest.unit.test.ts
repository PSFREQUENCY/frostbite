// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Group, Scene, type SkinnedMesh, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";

import {
  guest,
  guestNamed,
  heroes,
  type GuestName,
} from "../src/rules/heroes.ts";
import { buildActor, crownOf } from "../src/view/actor.ts";
import { riggedGuest } from "../src/view/heroes/guest.ts";
import type { Way } from "../src/view/poses.ts";
import { createPortrait } from "../src/view/portrait.ts";
import type { Seat } from "../src/view/seat-pose.ts";
import type { Stage } from "../src/view/stage.ts";

const dt = 1 / 30;
const made = (name: GuestName = "Sid") => riggedGuest(name, 1.86);
const both = ["Sid", "Chaos"] as const;
const boneAt = (root: Group, name: string): Vector3 => {
  root.updateMatrixWorld(true);
  const bone = root.getObjectByName(name);
  if (bone === undefined) throw new Error(`no ${name}`);
  return bone.getWorldPosition(new Vector3());
};

describe("the guests", () => {
  it("are Sid and Chaos, heroes like the others, in the partner's own bodies with their credit in the notices", () => {
    expect(heroes[guest]?.name).toBe("Sid");
    const [sid, chaos] = both.map((name) =>
      heroes.findIndex((one) => one.name === name),
    );
    expect([sid, chaos].map((id = -1) => guestNamed(id))).toEqual([...both]);
    expect([guestNamed(0), guestNamed(99)]).toEqual([null, null]);
    const notices = readFileSync(
      join(import.meta.dirname, "../assets/third-party-notices.txt"),
      "utf8",
    );
    for (const name of both) {
      const { root } = made(name);
      const skins: SkinnedMesh[] = [];
      root.traverse((part) => {
        if ("isSkinnedMesh" in part) skins.push(part as SkinnedMesh);
      });
      expect(skins.length, name).toBeGreaterThan(1);
      expect(root.name).toBe(`model-${name.toLowerCase()}`);
      expect(notices).toContain(name);
    }
    expect(crownOf(guest)).toBeGreaterThan(1.6);
    expect(notices).toMatch(/APPRECIATORS/u);
  });

  it("have one skeleton between them, so that Chaos walks as Sid was recorded, with a tail and a wing besides", () => {
    const [sid, chaos] = both.map((name) => {
      // (Each as tall as they were made.)
      const one = riggedGuest(name, name === "Sid" ? 1.86 : 1.965);
      for (let k = 0; k < 40; k += 1) one.update(5, dt, false);
      return one;
    });
    if (sid === undefined || chaos === undefined) return;
    for (const name of ["hand_l", "foot_r", "head"])
      expect(
        boneAt(chaos.root, name).distanceTo(boneAt(sid.root, name)),
        name,
      ).toBeLessThan(1e-4);
    expect(sid.root.getObjectByName("tail_1")).toBeUndefined();
    expect(chaos.root.getObjectByName("wing")).toBeDefined();
  });

  it("never holds the tail still, and has it swing with the step and stream out in the air", () => {
    const swung = (pace: number, air = -1): number => {
      const chaos = made("Chaos");
      const at: Vector3[] = [];
      for (let k = 0; k < 90; k += 1) {
        chaos.update(pace, dt, false, null, "upright", air);
        const hips = boneAt(chaos.root, "pelvis");
        at.push(boneAt(chaos.root, "tail_5").sub(hips));
      }
      const late = at.slice(45);
      const first = late[0] ?? new Vector3();
      return Math.max(...late.map((one) => one.distanceTo(first)));
    };
    const [still, run, jump] = [swung(0), swung(14), swung(0, 0.5)];
    expect(still).toBeGreaterThan(0.02);
    expect(run).toBeGreaterThan(still);
    expect(jump).toBeGreaterThan(0.02);
  });

  it("does all of it: walks, runs, ducks, jumps, swims, flies, cheers, crawls, climbs and hangs, with every bone in its place", () => {
    const does = (
      way: Way,
      pace: number,
      air = -1,
      cheering = false,
      seat: Seat = null,
    ): { readonly foot: number; readonly head: number } => {
      const sid = made();
      const feet: number[] = [];
      for (let k = 0; k < 45; k += 1) {
        sid.root.rotation.y = k * 0.02;
        sid.update(pace, dt, cheering, seat, way, air);
        feet.push(boneAt(sid.root, "foot_l").z);
      }
      return {
        foot: Math.max(...feet) - Math.min(...feet),
        head: boneAt(sid.root, "head").y,
      };
    };
    const still = does("upright", 0);
    expect(still.head).toBeGreaterThan(1.3);
    // The faster he goes the longer the stride.
    const [walk, run, sprint] = [5, 14, 22].map((pace) =>
      does("upright", pace),
    );
    expect(walk?.foot).toBeGreaterThan(still.foot + 0.2);
    expect(run?.foot).toBeGreaterThan(walk?.foot ?? 9);
    expect(sprint?.foot).toBeGreaterThan(walk?.foot ?? 9);
    for (const pace of [0, 4])
      expect(does("crouch", pace).head).toBeLessThan(still.head - 0.1);
    expect(does("crawl", 3).head).toBeLessThan(still.head - 0.4);
    expect(does("swim", 4).head).toBeLessThan(still.head - 0.4);
    for (const way of ["climb", "hang", "sit", "fly"] as const)
      expect(Number.isFinite(does(way, 4).head), way).toBe(true);
    expect(does("upright", 0, 0.5).head).not.toBeCloseTo(still.head, 3);
    expect(does("upright", 0, -1, true).head).not.toBeCloseTo(still.head, 3);
    for (const seat of ["seat", "saddle", "pedal", "deck", "ledge"] as const)
      expect(does("upright", 6, -1, false, seat).head, seat).toBeLessThan(
        still.head + 0.1,
      );
  });

  it("throws an arm up to whoever is watching, left standing a while, and not before", () => {
    const sid = made();
    const hands: number[] = [];
    for (let k = 0; k < 30 * 11; k += 1) {
      sid.update(0, dt, false);
      hands.push(
        Math.max(boneAt(sid.root, "hand_l").y, boneAt(sid.root, "hand_r").y),
      );
    }
    const early = Math.max(...hands.slice(0, 30 * 8));
    expect(Math.max(...hands.slice(30 * 8))).toBeGreaterThan(early + 0.2);
  });
});

describe("a hero's face for the box they speak from", () => {
  const penOf = (side: number) => {
    const put: Uint8ClampedArray[] = [];
    const pen = {
      canvas: { width: side },
      createImageData: (w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
      }),
      putImageData: ({ data }: { data: Uint8ClampedArray }) =>
        void put.push(data),
    } as unknown as CanvasRenderingContext2D;
    return { pen, put };
  };
  const stageWith = (points: Uint8Array | null): Stage => ({
    camera: {} as never,
    draw: vi.fn(),
    snap: vi.fn(() => points),
  });

  it("is drawn the right way up, and the hero put straight back where they were", () => {
    const actor = buildActor(6);
    const [home, city] = [new Group(), new Scene()];
    city.add(home);
    home.add(actor.root);
    actor.root.position.set(5, 6, 7);
    actor.root.visible = false;
    // Two by two, the bottom row dark and the top one light.
    const points = new Uint8Array(16).fill(0);
    points.fill(255, 8);
    const stage = stageWith(points);
    const { pen, put } = penOf(2);
    const portrait = createPortrait(stage, [actor]);
    expect(portrait(0, pen)).toBe(true);
    expect([put[0]?.[0], put[0]?.[8], put[0]?.[3]]).toEqual([255, 0, 255]);
    expect(actor.root.parent).toBe(home);
    expect(actor.root.position.toArray()).toEqual([5, 6, 7]);
    expect(actor.root.visible).toBe(false);
  });

  it("waits for a guest whose pictures are not read, and says so where there is no picture to be had", () => {
    const waiting = { ...buildActor(6), ready: () => false };
    const { pen, put } = penOf(2);
    const lone = buildActor(7);
    const portrait = createPortrait(stageWith(null), [waiting, lone]);
    expect([portrait(0, pen), portrait(1, pen), portrait(9, pen)]).toEqual([
      false,
      false,
      false,
    ]);
    expect([put.length, lone.root.parent]).toEqual([0, null]);
  });
});
