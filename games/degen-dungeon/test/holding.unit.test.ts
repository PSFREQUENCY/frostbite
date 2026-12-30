import { Group, Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import type { Limb } from "../src/view/heroes/limbs.ts";
import {
  holdOn,
  type Limbs,
  reachOut,
  rested,
  standOn,
} from "../src/view/holding.ts";

const up = new Vector3(0, 1, 0);

describe("holding on", () => {
  // Somebody made of four sticks, whose feet nobody has measured.
  const sticks = () => {
    const root = new Group();
    const limb = (x: number, y: number): Limb => {
      const upper = new Group();
      upper.position.set(x, y, 0);
      root.add(upper);
      const end = new Group();
      end.position.set(0, -0.6, 0);
      upper.add(end);
      return {
        end: (into) => end.getWorldPosition(into),
        fore: null,
        upper,
      };
    };
    const limbs: Limbs = {
      feet: [limb(0.1, 0.7), limb(-0.1, 0.7)],
      hands: [limb(0.25, 1.4), limb(-0.25, 1.4)],
    };
    return { limbs, root };
  };
  const bars = [new Vector3(0.3, 1.2, 0.5), new Vector3(-0.3, 1.2, 0.5)];
  const [left = up, right = up] = bars;

  it("brings the hands to the bars and no further than they reach, and does nothing till it has begun", () => {
    const { limbs, root } = sticks();
    holdOn(root, limbs, { hands: [left, right], palms: 0, part: 0 });
    const before = limbs.hands[0].end(new Vector3());
    expect(before.y).toBeCloseTo(0.8);
    holdOn(root, limbs, { hands: [left, right], palms: 0, part: 1 });
    expect(limbs.hands[0].end(new Vector3()).distanceTo(left)).toBeLessThan(
      0.15,
    );
    // The feet were asked for nothing.
    expect(limbs.feet[0].end(new Vector3()).y).toBeCloseTo(0.1);
  });

  it("reaches out with the nearer hand, and not at all for what is across the street", () => {
    const { limbs, root } = sticks();
    reachOut(root, limbs, right, 0);
    expect(root.position.length()).toBe(0);
    reachOut(root, limbs, right, 1);
    const [far, near] = limbs.hands.map((hand) =>
      hand.end(new Vector3()).distanceTo(right),
    );
    expect(near).toBeLessThan(far ?? 0);
    const other = sticks();
    reachOut(other.root, other.limbs, new Vector3(9, 1, 9), 1);
    expect(other.root.position.length()).toBeCloseTo(0);
  });

  it("stands on a deck by the ankles, measured or not, on two legs or four", () => {
    for (const quad of [false, true]) {
      const { limbs, root } = sticks();
      const all = quad ? { ...rested(limbs, 2), quad } : limbs;
      const [front, back] = [new Vector3(5, 0.1, 5.2), new Vector3(5, 0.1, 5)];
      standOn(
        root,
        all,
        {
          at: new Vector3(5, 0, 5),
          feet: [front, back],
          grab: null,
          hands: [
            [0.3, 0.5, 0.1],
            [0.3, 0.5, 0.1],
          ],
          turn: new Quaternion(),
          up,
        },
        1.8,
      );
      expect(root.position.toArray()).toEqual([5, 0, 5]);
      const toe = limbs.feet[0].end(new Vector3());
      expect(Math.abs(toe.z - 5.2)).toBeLessThan(0.15);
    }
  });
});
