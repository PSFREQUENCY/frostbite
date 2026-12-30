import { Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { acts, isAct, type ActName } from "../src/view/people/body/act-list.ts";
import { lastsOf, perform, reached } from "../src/view/people/body/acts.ts";
import { bindingsOf, personOf } from "../src/view/people/body/people.ts";
import { buildRig, limits } from "../src/view/people/body/rig.ts";
import { stepsOf } from "../src/view/people/crowd/steps.ts";
import { slow } from "./support/slow.ts";

const person = personOf("kojo");
const rig = buildRig(person.build, {
  bindings: bindingsOf(person),
  legs: person.legs,
  offsets: person.offsets,
});
const heightOf = (name: string): number =>
  new Vector3().setFromMatrixPosition(rig.joint(name).matrixWorld).y;
const at = (name: ActName, seconds: number): void => {
  perform(rig, acts[name], seconds, {});
};

describe("the movements put together by hand", () => {
  it("ask for nothing a joint cannot do, begin and end standing unless they go round, and take their time", () => {
    for (const [name, act] of Object.entries(acts)) {
      const lasts = lastsOf(act);
      expect(lasts, name).toBeGreaterThan(0.9);
      for (const { pose } of act.keys)
        for (const [channel, value] of Object.entries(pose)) {
          const [least, most] = limits[channel] ?? [0, -1];
          expect(most, `${name} ${channel}`).toBeGreaterThan(least);
          expect(Math.abs(value)).toBeLessThan(3.1);
        }
      const [first, last] = [act.keys[0], act.keys.at(-1)];
      if ("loop" in act) expect(last?.pose, name).toEqual(first?.pose);
      else expect([first?.pitch ?? 0, last?.pitch ?? 0], name).toEqual([0, 0]);
    }
    expect([isAct("fallOn"), isAct("walkEasy")]).toEqual([true, false]);
  });

  it("pass through every pose at its time, never past one, and go round or hold their last", () => {
    const act = {
      keys: [
        { at: 0, pose: { elbowL: 0 } },
        { at: 1, pose: { elbowL: 1 }, up: 0.5 },
        { at: 2, pose: { elbowL: 0 } },
      ],
    };
    const elbow = (seconds: number, loop = false): number =>
      reached({ ...act, loop }, seconds).pose.elbowL ?? -1;
    expect([elbow(0), elbow(1), elbow(5)]).toEqual([0, 1, 0]);
    for (let t = 0; t <= 2; t += 0.05) {
      expect(elbow(t)).toBeGreaterThanOrEqual(0);
      expect(elbow(t)).toBeLessThanOrEqual(1);
    }
    expect(elbow(3, true)).toBeCloseTo(1);
    expect(elbow(-1, true)).toBeCloseTo(1);
    expect(reached(act, 1).root.up).toBe(0.5);
  });

  it("put a body down on its back or its hands and knees, on the ground and never under it, and stand it up again", () => {
    at("fallBack", 0);
    const standing = heightOf("head");
    for (const name of ["fallBack", "fallOn"] as const) {
      at(name, 1.05);
      expect(heightOf("head"), name).toBeLessThan(standing * 0.35);
      expect(heightOf("pelvis"), name).toBeLessThan(0.4);
      for (let t = 0; t < lastsOf(acts[name]); t += 0.1) {
        at(name, t);
        for (const joint of ["head", "pelvis", "kneeL", "kneeR", "wristL"])
          expect(heightOf(joint), `${name} ${joint}`).toBeGreaterThan(0);
      }
      at(name, 99);
      expect(heightOf("head"), name).toBeCloseTo(standing, 1);
    }
    // A leap is off the ground, and the same to the other side.
    at("leapL", 0.28);
    expect(Math.min(heightOf("ankleL"), heightOf("ankleR"))).toBeGreaterThan(
      0.3,
    );
    const left = heightOf("wristL");
    at("leapR", 0.28);
    expect(heightOf("wristR")).toBeCloseTo(left, 2);
  });

  it(
    "are written down for a crowd beside the recorded ones, with where each hand is",
    () => {
      const steps = stepsOf(person, ["standEasy", "hoist", "fallBack"]);
      const hand = (row: number, side: "L" | "R") =>
        steps.hand(row, side, new Vector3());
      // A sign goes up in both hands, before them; standing, a hand hangs by the thigh.
      const up = steps.row("hoist", 0.25);
      expect(hand(up, "R").y).toBeGreaterThan(1.4);
      expect(hand(up, "L").z).toBeGreaterThan(0.1);
      expect(hand(steps.row("standEasy", 0), "R").y).toBeLessThan(1.1);
      // What goes round goes round; a fall over is over.
      expect(steps.row("hoist", 1.25)).toBe(up);
      expect(steps.row("fallBack", 60)).toBe(steps.row("fallBack", 90));
      expect(steps.row("fallBack", -1)).toBe(steps.row("fallBack", 0));
      expect(steps.row("cheer", 1)).toBe(0);
    },
    slow,
  );
});
