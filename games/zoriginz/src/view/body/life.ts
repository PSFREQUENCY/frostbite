import type { Face } from "./face.ts";
import type { Feeling } from "./faces.ts";

// The small life of a face and hands: the mood's face and brows eased in, a blink every few seconds, the mouth opening and closing while
// speaking, and fingers that close round what a hand holds.
type Add = (name: string, x: number, y: number, z: number) => void;

const deg = Math.PI / 180;
const ease = (from: number, to: number, rate: number, dt: number): number =>
  from + (to - from) * (1 - Math.exp(-rate * dt));
const fingers = ["index", "middle", "ring", "pinky"] as const;

export interface FaceLayer {
  update(
    face: Face,
    want: Feeling,
    speaking: boolean,
    dt: number,
    time: number,
  ): void;
}

export function createFaceLayer(seed: number): FaceLayer {
  let lift = 0;
  let frown = 0;
  let blinkIn = 1 + (seed % 5);
  let blinking = -1;
  return {
    update(face, want, speaking, dt, time) {
      lift = ease(lift, want.lift, 6, dt);
      frown = ease(frown, want.frown, 6, dt);
      // In steps of a fifth, so the face is repainted only a few times as a mood comes in.
      face.brows(Math.round(lift * 5) / 5, Math.round(frown * 5) / 5);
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
      // Speaking, the mouth opens and closes about three times a second.
      const talking = speaking && Math.sin(time * 18 + seed) > 0.15;
      face.show(talking ? "open" : want.painted);
      face.blink(shut);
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
