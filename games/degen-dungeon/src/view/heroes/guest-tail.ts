import type { GuestBody } from "./guest-body.ts";
import { settle } from "./springs.ts";

// What a guest has besides arms and legs, for whoever has it (Chaos: a tail of five joints and a small wing). The tail is never still: a
// slow wave runs up it standing, it swings from side to side with every step, trails out behind a turn and a run, and streams up on the
// way down from a jump; the wing gives a flick now and then, and beats in the air. Each joint adds its own turn to the one under it.
export interface Tail {
  // How fast they are going (metres a second), how fast they are turning (radians a second), and whether they are off the ground.
  swing(speed: number, turned: number, aloft: boolean, dt: number): void;
}
const joints = [1, 2, 3, 4, 5].map((k) => `tail_${String(k)}`);

export function createTail(body: GuestBody): Tail | null {
  if (body.bone("tail_1") === body.root) return null;
  let [time, stride, going, aside, up] = [0, 0, 0, 0, 0];
  return {
    swing(speed, turned, aloft, dt) {
      time += dt;
      stride += dt * Math.min(12, 4 + speed * 1.6);
      going += (Math.min(1, speed / 4) - going) * settle(5, dt);
      aside += (turned * 0.09 - aside) * settle(4, dt);
      up += ((aloft ? 1 : 0) - up) * settle(6, dt);
      joints.forEach((name, k) => {
        // The wave gets to each joint a little after the one before, and is larger toward the tip.
        const late = k * 0.62;
        const wide = 0.05 + k * 0.022;
        const idle = Math.sin(time * 1.5 - late) * wide * (1 - going * 0.5);
        const swung = Math.sin(stride - late) * wide * 1.5 * going;
        body.turn(
          name,
          // Back and down with speed, and up over the head on the way down.
          (k === 0 ? -0.34 : -0.05) * going +
            Math.sin(time * 0.9 - late) * 0.035 +
            up * 0.1,
          aside,
          idle + swung + aside * 0.5,
        );
      });
      const flick = Math.max(0, Math.sin(time * 0.8)) ** 12;
      const beat = Math.sin(time * 22) * (0.28 * up + 0.16 * flick);
      body.turn("wing", 0, beat, beat * 0.6 + 0.1 * going);
    },
  };
}
