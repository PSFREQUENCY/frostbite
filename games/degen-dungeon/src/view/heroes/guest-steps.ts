import { Quaternion } from "three";

import { bytesOf } from "../bytes.ts";
import { type GuestBody, type GuestMove, moves } from "./guest-body.ts";
import { settle } from "./springs.ts";

// A guest's recorded moves on their body, each eased in and out over a fifth of a second. Getting about is played by distance: the walk,
// the run and the sprint are mixed for the speed, all on the same foot, so that the feet keep up with the ground.
export interface Steps {
  // How much of them is getting about (0 standing, 1 at a run).
  readonly going: number;
  // `doing` is what they are at other than standing or getting about; `air` how far through a jump they are (0 to 1).
  step(doing: GuestMove | null, speed: number, air: number, dt: number): void;
}
interface Move {
  readonly beat: number;
  readonly frames: number;
  readonly hip: Int16Array;
  readonly list: readonly number[];
  readonly pace: number;
  readonly seconds: number;
  readonly still: readonly (readonly [number, readonly number[]])[];
  readonly turns: Int16Array;
}
const opened = new Map<GuestMove, Move>();
function moveOf(name: GuestMove): Move {
  const known = opened.get(name);
  if (known !== undefined) return known;
  const one = moves[name];
  const made: Move = {
    beat: one.beat,
    frames: one.frames,
    hip: new Int16Array(bytesOf(one.hip).buffer),
    list: one.joints,
    pace: one.pace,
    seconds: one.seconds,
    still: Object.entries(one.still).map(
      ([joint, turn]) => [Number(joint), turn] as const,
    ),
    turns: new Int16Array(bytesOf(one.turns).buffer),
  };
  opened.set(name, made);
  return made;
}
const gaits = ["Walk", "Run", "Sprint"] as const;
const [from, to] = [new Quaternion(), new Quaternion()];

export function createSteps(body: GuestBody): Steps {
  const much = new Map<GuestMove, number>([["Stand", 1]]);
  const own = body.own;
  const rest = body.own.map((turn) => turn.clone());
  const rise = body.hips.clone();
  let [time, phase, going, begun] = [0, 0, 0, 0];
  // One move, at a share of the way through it (0 to 1), laid over what is there by a share of its own.
  const lay = (name: GuestMove, at: number, part: number): void => {
    const move = moveOf(name);
    const frame = Math.min(0.9999, Math.max(0, at)) * (move.frames - 1);
    const [first, t] = [Math.floor(frame), frame % 1];
    const many = move.list.length;
    const read = (into: Quaternion, k: number): Quaternion =>
      into.set(
        (move.turns[k * 4] ?? 0) / 32_767,
        (move.turns[k * 4 + 1] ?? 0) / 32_767,
        (move.turns[k * 4 + 2] ?? 0) / 32_767,
        (move.turns[k * 4 + 3] ?? 0) / 32_767,
      );
    move.list.forEach((joint, k) => {
      read(from, first * many + k);
      own[joint]?.slerp(from.slerp(read(to, (first + 1) * many + k), t), part);
    });
    for (const [joint, turn] of move.still)
      own[joint]?.slerp(from.fromArray(turn), part);
    const high = (axis: number): number => {
      const [a, b] = [first * 3 + axis, first * 3 + 3 + axis].map(
        (k) => (move.hip[k] ?? 0) / 10_000,
      );
      return (a ?? 0) + ((b ?? 0) - (a ?? 0)) * t;
    };
    body.hips.set(
      body.hips.x + (high(0) - body.hips.x) * part,
      body.hips.y + (high(1) - body.hips.y) * part,
      body.hips.z + (high(2) - body.hips.z) * part,
    );
  };
  return {
    get going() {
      return going;
    },
    step(doing, speed, air, dt) {
      time += dt;
      const moving = doing === null && speed > 0.2;
      going +=
        ((moving ? Math.min(1, speed / 4.6) : 0) - going) * settle(9, dt);
      // Between which two of the gaits this speed is, and how far.
      const paces = gaits.map((gait) => moveOf(gait).pace);
      const [walk = 1, run = 5, sprint = 6] = paces;
      const quick = Math.min(1, Math.max(0, (speed - walk) / (run - walk)));
      const flat = Math.min(1, Math.max(0, (speed - run) / (sprint - run)));
      const parts = [1 - quick, quick * (1 - flat), quick * flat];
      const stride = gaits.reduce((sum, gait, k) => {
        const { pace, seconds } = moveOf(gait);
        return sum + (parts[k] ?? 0) * pace * seconds;
      }, 0);
      if (moving) phase = (phase + (speed / Math.max(0.3, stride)) * dt) % 1;
      const wanted = new Map<GuestMove, number>();
      if (moving) gaits.forEach((gait, k) => wanted.set(gait, parts[k] ?? 0));
      else wanted.set(doing ?? "Stand", 1);
      if ((much.get(doing ?? "Stand") ?? 0) < 0.02) begun = time;
      for (const name of [...much.keys(), ...wanted.keys()]) {
        const was = much.get(name) ?? 0;
        const next = was + ((wanted.get(name) ?? 0) - was) * settle(12, dt);
        if (next < 0.004) much.delete(name);
        else much.set(name, next);
      }
      own.forEach((turn, k) => turn.copy(rest[k] ?? turn));
      body.hips.copy(rise);
      let sum = 0;
      for (const [name, share] of much) {
        const { beat, seconds } = moveOf(name);
        const at = gaits.some((gait) => gait === name)
          ? (phase + beat) % 1
          : name === "CrouchWalk"
            ? ((time * speed) / 1.9) % 1
            : name === "Crouch"
              ? 0.5
              : name === "JumpFallLand"
                ? 0.12 + 0.76 * Math.max(0, Math.min(1, air))
                : ((time - (name === "Stand" ? 0 : begun)) / seconds) % 1;
        sum += share;
        lay(name, at, share / sum);
      }
    },
  };
}
