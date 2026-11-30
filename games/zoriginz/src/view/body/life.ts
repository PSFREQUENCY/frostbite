import { Bone, Vector3 } from "three";

import type { Face } from "./faces.ts";
import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";

// The small life of a face and hands: the mood's brows, lids, corners of the mouth and jaw eased in; a blink every few seconds; the
// jaw moving while speaking; and fingers that close round what a hand holds.
type Add = (name: string, x: number, y: number, z: number) => void;

const deg = Math.PI / 180;
const ease = (from: number, to: number, rate: number, dt: number): number =>
  from + (to - from) * (1 - Math.exp(-rate * dt));
const fingers = ["index", "middle", "ring", "pinky"] as const;

export interface FaceLayer {
  place(bones: readonly Bone[], frame: Frame): void;
  update(
    add: Add,
    want: Face,
    speaking: boolean,
    dt: number,
    time: number,
  ): void;
}

export function createFace(seed: number): FaceLayer {
  let face: Face = { jaw: 0, lids: 0.12, lift: 0, smile: 0.0018, tilt: 0 };
  let blinkIn = 1 + (seed % 5);
  let blinking = -1;
  return {
    place(bones, frame) {
      const h = frame.proportions.head;
      for (const [side, s] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        bones[at(`brow${side}`)]?.position
          .copy(frame.local[at(`brow${side}`)] ?? new Vector3())
          .add(new Vector3(0, face.lift * h, 0));
        bones[at(`mouth${side}`)]?.position
          .copy(frame.local[at(`mouth${side}`)] ?? new Vector3())
          .add(
            new Vector3(
              s * Math.max(0, face.smile) * 0.4 * h,
              face.smile * h,
              0,
            ),
          );
      }
    },
    update(add, want, speaking, dt, time) {
      face = {
        jaw: ease(face.jaw, want.jaw, 6, dt),
        lids: ease(face.lids, want.lids, 6, dt),
        lift: ease(face.lift, want.lift, 6, dt),
        smile: ease(face.smile, want.smile, 6, dt),
        tilt: ease(face.tilt, want.tilt, 6, dt),
      };
      blinkIn -= dt;
      if (blinkIn <= 0) {
        blinking = 0;
        blinkIn = 2 + ((time * 7919 + seed) % 4);
      }
      const shut =
        blinking >= 0 && blinking < 0.16
          ? Math.sin((blinking / 0.16) * Math.PI)
          : 0;
      if (blinking >= 0) blinking = blinking >= 0.16 ? -1 : blinking + dt;
      const talking = speaking
        ? Math.max(0, Math.sin(time * 15) * Math.sin(time * 4.3 + 1)) * 14
        : 0;
      for (const [side, s] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        add(`lid${side}`, (face.lids + (1.05 - face.lids) * shut) * 1.05, 0, 0);
        add(`brow${side}`, 0, 0, s * face.tilt * deg);
      }
      add("jaw", (face.jaw + talking) * deg, 0, 0);
    },
  };
}

// Closes each hand by `curl` (0 open, 1 a fist; below 0 the index finger points).
export function closeHands(add: Add, left: number, right: number): void {
  for (const [side, curl] of [
    ["L", left],
    ["R", right],
  ] as const) {
    const s = side === "L" ? -1 : 1;
    fingers.forEach((finger, index) => {
      const closed = curl < 0 ? (index === 0 ? 0 : 1) : curl;
      [70, 88, 62].forEach((most, joint) =>
        add(
          `${finger}${String(joint + 1)}${side}`,
          0,
          0,
          s * closed * most * deg * (1 + index * 0.04),
        ),
      );
    });
    [18, 32, 38].forEach((most, joint) =>
      add(
        `thumb${String(joint + 1)}${side}`,
        0,
        0,
        s * Math.abs(curl) * most * deg,
      ),
    );
  }
}
