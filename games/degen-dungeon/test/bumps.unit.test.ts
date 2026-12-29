import { InstancedMesh, Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import {
  bumpFor,
  createBumps,
  fallen,
  gone,
  moverOf,
  reactionOf,
  type Going,
  type Mover,
} from "../src/view/bumps.ts";
import { buildCrowd } from "../src/view/crowd.ts";
import { buildWalkers } from "../src/view/walkers.ts";
import { started } from "./support/replay.ts";
import { slow } from "./support/slow.ts";

// The hero heading east (0) at the origin, walking, running or driving.
const hero = (more: Partial<Mover> = {}): Mover => ({
  heading: 0,
  moving: true,
  riding: false,
  running: false,
  x: 0,
  z: 0,
  ...more,
});
// Facing: 0 south, a quarter turn east.
const east = Math.PI / 2;
const going = (more: Partial<Going> = {}): Going => ({
  doing: { at: 0, move: "standEasy" },
  turn: east,
  x: 0.5,
  z: 0,
  ...more,
});

describe("bumping into people", () => {
  it("shoves a person walked into, knocks most over at a run, catches a shoulder in passing, and leaves alone anyone a step away", () => {
    expect(bumpFor(hero(), 0.5, 0, 1, 3)).toEqual({
      at: 3,
      kind: "shove",
      x: 1,
      z: 0,
    });
    const run = Array.from(
      { length: 200 },
      (_, index) =>
        bumpFor(hero({ running: true }), 0.4, 0, index, 3)?.kind ?? "none",
    );
    const down = run.filter((kind) => kind === "fall").length;
    expect(down).toBeGreaterThan(110);
    expect(run.filter((kind) => kind === "shove").length).toBe(200 - down);
    expect(bumpFor(hero(), 0.3, 0.5, 1, 3)?.kind).toBe("brush");
    expect(bumpFor(hero(), 1.2, 0, 1, 3)).toBeNull();
    // Nobody is knocked by a hero who stands still.
    expect(bumpFor(hero({ moving: false }), 0.5, 0, 1, 3)).toBeNull();
    // Right on top of them, they go the way the hero faces.
    expect(bumpFor(hero({ heading: Math.PI / 2 }), 0, 0, 1, 0)?.z).toBeCloseTo(
      1,
    );
  });

  it("sees most people leap sideways clear of a ride and the rest knocked over, each by their own luck", () => {
    const by = (z: number) =>
      Array.from({ length: 200 }, (_, index) =>
        bumpFor(hero({ riding: true }), 2, z, index, 0),
      );
    const dodged = by(0.5).filter((bump) => bump?.kind === "dodge");
    expect(dodged.length).toBeGreaterThan(110);
    expect(dodged.length).toBeLessThan(170);
    expect(by(0.5).filter((bump) => bump?.kind === "fall").length).toBe(
      200 - dodged.length,
    );
    // A dodge is sideways, away from the ride's line: south of an eastbound ride goes further south.
    expect([dodged[0]?.x, dodged[0]?.z]).toEqual([-0, 1]);
    expect(by(-0.5).find((bump) => bump?.kind === "dodge")?.z).toBe(-1);
    expect(bumpFor(hero({ riding: true }), 4, 0, 1, 0)).toBeNull();
  });

  it("goes by which side of them was hit: back on their heels, on to their hands, half round, or a leap to the left or the right", () => {
    const hit = (
      kind: "brush" | "dodge" | "fall" | "shove",
      x: number,
      z = 0,
    ) => reactionOf({ at: 0, kind, x, z }, east).move;
    expect([hit("shove", 1), hit("shove", -1)]).toEqual(["reelOn", "reelBack"]);
    expect([hit("fall", 1), hit("fall", -1)]).toEqual(["fallOn", "fallBack"]);
    // Facing east, north is to their left.
    expect([hit("dodge", 0, -1), hit("dodge", 0, 1)]).toEqual([
      "leapL",
      "leapR",
    ]);
    expect([hit("brush", 0, 1), hit("brush", 0, -1)]).toEqual([
      "brushL",
      "brushR",
    ]);
    // Pushed back they go on facing whoever it was.
    const { turn } = reactionOf({ at: 0, kind: "shove", x: -1, z: 0 }, 0.4);
    expect(Math.sin(turn)).toBeCloseTo(1);
  });

  it("carries them along the ground step by step, and brings what they hold down with a fall and up again", () => {
    expect([gone("reelOn", 0), gone("reelOn", 9)]).toEqual([0, 1.6]);
    expect(gone("reelOn", 0.4)).toBeGreaterThan(gone("reelOn", 0.2));
    expect(gone("hoist", 1)).toBe(0);
    expect([fallen(0), fallen(1.5), fallen(4)]).toEqual([0, 1, 0]);
  });

  it("keeps each person's reaction going, walks them back to their place, and only then can they be hit again", () => {
    const bumps = createBumps(2);
    const near = hero();
    const far = going({ x: 3 });
    expect(bumps.place(0, far, 0, near, false)).toBe(far);
    const at = (seconds: number, by: Mover | null = null) =>
      bumps.place(0, going(), seconds, by, false);
    expect(at(1, near).doing.move).toBe("reelOn");
    // Out of what they were doing into it, not all at once.
    expect(at(1.05).doing.was?.much).toBeGreaterThan(0.1);
    const out = at(1.9);
    expect(out.x).toBeGreaterThan(1.8);
    expect(out.doing.move).toBe("reelOn");
    // Up, they turn and step back, and are who they were.
    const back = at(3.6);
    expect([back.doing.move, back.x > 0.5]).toEqual(["walkEasy", true]);
    expect(at(4.3).x).toBeLessThan(1);
    expect(at(6)).toEqual(going());
    expect(at(6.1, near).doing.move).toBe("reelOn");
    // A clock put back starts them over.
    expect(at(2)).toEqual(going());
    expect(bumps.place(1, far, 3, near, false)).toBe(far);
  });

  it("has whoever walks on go on from where they got up, as late as they were held up", () => {
    const bumps = createBumps(1);
    const at = (seconds: number, by: Mover | null = null) =>
      bumps.place(0, going(), seconds, by, true);
    expect(bumps.late(0, 5)).toBe(0);
    at(1, hero());
    expect(bumps.late(0, 2)).toBeCloseTo(1);
    expect(bumps.late(0, 60)).toBeCloseTo(2.1);
    const on = at(3.2);
    expect([on.doing.move, on.doing.was?.move]).toEqual([
      "standEasy",
      "reelOn",
    ]);
    at(8);
    expect(bumps.late(0, 60)).toBeCloseTo(2.1);
  });

  it(
    "feels the hero only on the ground, and the street's walkers and crowds take a hero without fuss",
    () => {
      const day = started(1, 7, 1);
      expect(moverOf(day, 1, 2, 0)).toEqual({
        heading: 0,
        moving: false,
        riding: false,
        running: false,
        x: 1,
        z: 2,
      });
      expect(moverOf({ ...day, dir: 4, gait: 1 }, 1, 2, 0)?.running).toBe(true);
      expect(moverOf({ ...day, ride: "car" }, 1, 2, 0)?.riding).toBe(true);
      for (const off of [
        { level: 1 },
        { ride: "boat" as const },
        { level: 1, ride: "heli" as const },
        { ride: "saucer" as const },
      ])
        expect(moverOf({ ...day, ...off }, 1, 2, 0)).toBeNull();
      // Where the first of a mesh's people stands, and which step of which movement they are in.
      const first = (mesh: InstancedMesh | undefined) => {
        const matrix = new Matrix4();
        mesh?.getMatrixAt(0, matrix);
        return {
          at: new Vector3().setFromMatrixPosition(matrix),
          row: mesh?.geometry.getAttribute("rows").getX(0) ?? -1,
        };
      };
      const meshOf = (
        root: { getObjectByName: (name: string) => unknown },
        name: string,
      ) => {
        const found = root.getObjectByName(name);
        return found instanceof InstancedMesh ? found : undefined;
      };
      const walkers = buildWalkers();
      walkers.show(1, 1, null);
      // The nearest of the first kind is drawn first: watch them, where they are.
      const torsos = meshOf(walkers.root, "company-0");
      const awake = torsos?.count ?? 0;
      const before = first(torsos);
      const near = { x: before.at.x, z: before.at.z };
      // Walk into them: a moment later they have been sent a step or two, and they are not walking.
      walkers.show(1, 1, hero({ x: before.at.x - 0.2, z: before.at.z }));
      walkers.show(1.8, 1, null, near);
      const sent = first(torsos);
      expect(sent.at.distanceTo(before.at)).toBeGreaterThan(0.6);
      expect(sent.row).toBeGreaterThan(0);
      // Round a hero who stands still they walk.
      walkers.show(9, 1, hero({ moving: false, ...near }), near);
      // At night the streets are emptier, and with nobody about nothing is drawn.
      walkers.show(9, 0.5, null, near);
      expect(torsos?.count).toBeLessThan(awake);
      walkers.show(9, 0, null);
      expect(walkers.root.visible).toBe(false);
      const crowd = buildCrowd();
      crowd.show("riot", 1, null);
      const bodies = meshOf(crowd.root, "company-0");
      const standing = first(bodies);
      crowd.show("riot", 1, hero({ x: standing.at.x, z: standing.at.z - 0.2 }));
      crowd.show("riot", 1.8, null);
      expect(first(bodies).at.distanceTo(standing.at)).toBeGreaterThan(0.6);
    },
    slow,
  );
});
