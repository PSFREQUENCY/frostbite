import { Euler, Quaternion, Vector3 } from "three";

import type { Body } from "./build.ts";
import { settleFeet } from "./feet.ts";
import { at, clampJoint, joints } from "./joints.ts";
import { closeHands, createFaceLayer } from "./life.ts";
import { faces, type Expression } from "./faces.ts";
import { poses, stand, type PoseName } from "./poses.ts";
import { spread, spreadOf } from "./turns.ts";

// The life in a body, in layers blended every frame: the stance it rests in, a gait from its speed (stride, bob, sway, counter-swinging
// arms, a lean into turns), an authored pose for a deed, breathing, blinking, eyes then head turning to what it looks at, a face, hands
// that close, feet set on the uneven ground by reaching, and cloth and hair on springs.
export interface Drive {
  readonly dt: number;
  readonly ground: (x: number, z: number) => number;
  readonly heading: number;
  readonly look: Vector3 | null;
  readonly mood: Expression;
  readonly pose: PoseName | null;
  readonly position: Vector3;
  readonly speaking: boolean;
}

export interface Animator {
  speed(): number;
  update(drive: Drive): void;
}

const count = joints.length;
const deg = Math.PI / 180;
const standing = new Float32Array(count * 3);
spread(stand, standing);
const ease = (from: number, to: number, rate: number, dt: number): number =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

export function createAnimator(body: Body, seed: number): Animator {
  const { bones, frame, group, look } = body;
  const angles = new Float32Array(count * 3);
  const angle = (i: number): number => angles[i] ?? 0;
  const euler = new Euler();
  const turn = new Quaternion();
  const scale = frame.proportions.legs;
  const elder = look.age === "elder";
  const child = look.age === "child";
  let phase = 0;
  let speed = 0;
  let turning = 0;
  let last: { heading: number; x: number; z: number } | null = null;
  let time = (seed % 997) * 0.37;
  let yaw = 0;
  let pitch = 0;
  let sink = 0;
  let bobBefore = 0;
  let from: { name: PoseName | null; weight: number } = {
    name: null,
    weight: 0,
  };
  let to: { name: PoseName | null; weight: number } = { name: null, weight: 0 };
  const cape = { angle: 0, speed: 0 };
  const hem = { angle: 0, speed: 0 };
  const spring = (
    state: { angle: number; speed: number },
    target: number,
    dt: number,
  ): number => {
    state.speed += ((target - state.angle) * 60 - state.speed * 9) * dt;
    state.angle += state.speed * dt;
    return state.angle;
  };
  const bone = (name: string) => bones[at(name)];
  const add = (name: string, x: number, y: number, z: number): void => {
    const index = at(name) * 3;
    angles[index] = angle(index) + x;
    angles[index + 1] = angle(index + 1) + y;
    angles[index + 2] = angle(index + 2) + z;
  };
  const blendPose = (slot: { name: PoseName | null; weight: number }): void => {
    if (slot.name === null || slot.weight <= 0) return;
    const pose = poses[slot.name];
    const { alt, held, main } = spreadOf(slot.name);
    const swing =
      alt === null
        ? 0
        : 0.5 - 0.5 * Math.cos((time * Math.PI * 2) / (pose.period ?? 1));
    for (let j = 0; j < count; j += 1) {
      if (held[j] !== 1) continue;
      for (let k = 0; k < 3; k += 1) {
        const i = j * 3 + k;
        const from = main[i] ?? 0;
        const target = from + ((alt?.[i] ?? from) - from) * swing;
        const now = angle(i);
        angles[i] = now + (target - now) * slot.weight;
      }
    }
  };
  const faceLayer = createFaceLayer(seed);
  return {
    speed: () => speed,
    update(drive) {
      const dt = Math.min(0.1, Math.max(0, drive.dt));
      time += dt;
      // How fast the body is going, and turning, from where it was.
      const moved =
        last === null
          ? 0
          : Math.hypot(drive.position.x - last.x, drive.position.z - last.z);
      const spin =
        last === null
          ? 0
          : Math.atan2(
              Math.sin(drive.heading - last.heading),
              Math.cos(drive.heading - last.heading),
            );
      last = {
        heading: drive.heading,
        x: drive.position.x,
        z: drive.position.z,
      };
      const before = speed;
      speed = dt > 0 ? ease(speed, Math.min(9, moved / dt), 10, dt) : speed;
      turning = dt > 0 ? ease(turning, spin / dt, 8, dt) : turning;
      const walk = Math.min(1, speed / 0.6);
      const run = Math.min(1, Math.max(0, (speed - 2.4) / 1.4));
      const stride = (0.62 + 0.3 * Math.min(speed, 4)) * scale * look.height;
      phase += (speed * dt * Math.PI) / stride;
      // The poses: the old one fades as the new one comes in.
      if (drive.pose !== to.name) {
        from = to;
        to = { name: drive.pose, weight: 0 };
      }
      to.weight = ease(to.weight, to.name === null ? 0 : 1, 7, dt);
      from.weight = ease(from.weight, 0, 7, dt);
      angles.set(standing);
      if (elder) {
        add("spine1", 12 * deg, 0, 0);
        add("spine2", 8 * deg, 0, 0);
        add("neck", -10 * deg, 0, 0);
      }
      const holds = (slot: {
        name: PoseName | null;
        weight: number;
      }): number =>
        slot.name !== null && poses[slot.name].legs === true ? slot.weight : 0;
      const legs = Math.max(holds(from), holds(to));
      const sin = Math.sin(phase);
      const cos = Math.cos(phase);
      const g = walk * (1 - legs);
      for (const [side, s] of [
        ["L", 1],
        ["R", -1],
      ] as const) {
        const leg = s > 0 ? phase : phase + Math.PI;
        const forward = Math.sin(leg);
        const swinging = Math.max(0, Math.cos(leg));
        const hip = -(0.42 + 0.22 * run) * forward * g;
        const knee =
          (0.1 + 0.3 * run + (0.78 + 0.5 * run) * swinging ** 1.5) * g;
        add(`hip${side}`, hip, 0, -0.05 * s * g);
        add(`knee${side}`, knee, 0, 0);
        add(
          `ankle${side}`,
          -(hip + knee) * (swinging > 0 ? 0.35 : 1) * g - 0.12 * swinging * g,
          0,
          0,
        );
        add(`toes${side}`, -0.3 * Math.max(0, -forward) * g, 0, 0);
        add(
          `shoulder${side}`,
          s * (0.32 + 0.3 * run + (child ? 0.15 : 0)) * sin * walk,
          0,
          0,
        );
        add(
          `elbow${side}`,
          -(0.12 + 0.18 * Math.max(0, -s * sin) + 1.15 * run) * walk,
          0,
          0,
        );
      }
      add("pelvis", 0, -0.1 * sin * walk, 0.04 * sin * walk);
      add("spine2", 0, 0.05 * sin * walk, 0);
      add("chest", 0, 0.12 * sin * walk, 0);
      add("spine1", (0.04 + 0.16 * run) * walk, 0, 0);
      // Standing still, the weight shifts from foot to foot; and always, the chest breathes.
      const idle = 1 - walk;
      const shift = Math.sin(time * 0.55 + seed);
      add("pelvis", 0, 0, 0.03 * shift * idle);
      add("spine1", 0, 0, -0.025 * shift * idle);
      const breath = Math.sin(time * (1.4 + run * 1.5));
      add("chest", 0.018 * breath, 0, 0);
      add("spine2", 0.008 * breath, 0, 0);
      add("clavicleL", 0, 0, 0.015 * breath);
      add("clavicleR", 0, 0, -0.015 * breath);
      blendPose(from);
      blendPose(to);
      // Eyes, then the head, turn to what the body looks at, if it is not behind them.
      let wantYaw = 0;
      let wantPitch = 0;
      if (drive.look !== null) {
        const local = group.worldToLocal(drive.look.clone());
        const head = frame.position[at("head")] ?? new Vector3();
        const dx = local.x - head.x;
        const dz = local.z - head.z;
        const away = Math.atan2(dx, dz);
        if (Math.abs(away) < 1.9) {
          wantYaw = away;
          wantPitch = Math.atan2(local.y - head.y, Math.hypot(dx, dz));
        }
      }
      yaw = ease(yaw, wantYaw, 4, dt);
      pitch = ease(pitch, wantPitch, 4, dt);
      add("neck", -0.3 * pitch, 0.36 * yaw, 0);
      add("head", -0.36 * pitch, 0.42 * yaw, -0.05 * turning * walk);
      // The eyes lead the head: they look the rest of the way there, as far as the lids allow.
      const clamp = (value: number, most: number): number =>
        Math.max(-most, Math.min(most, value));
      body.face.look(
        clamp(0.25 * yaw + 0.5 * (wantYaw - yaw), 0.6),
        clamp(0.3 * pitch + 0.5 * (wantPitch - pitch), 0.35),
      );
      faceLayer.update(
        body.face,
        faces[
          to.name === null ? drive.mood : (poses[to.name].face ?? drive.mood)
        ],
        drive.speaking,
        dt,
        time,
      );
      const pose = to.name === null ? null : poses[to.name];
      const closed = pose?.hands ?? [0.25, 0.25];
      closeHands(
        add,
        closed[0] * to.weight + 0.25 * (1 - to.weight),
        closed[1] * to.weight + 0.25 * (1 - to.weight),
      );
      // Every joint takes its turn, within its limits, on top of the turn it rests in.
      joints.forEach((spec, j) => {
        const target = bones[j];
        if (target === undefined) return;
        const [x, y, z] = clampJoint(
          spec,
          angle(j * 3),
          angle(j * 3 + 1),
          angle(j * 3 + 2),
        );
        // The turn is taken in the parent's frame, so an arm bound 45 degrees out still swings straight forward and back.
        target.quaternion
          .setFromEuler(euler.set(x, y, z))
          .multiply(frame.rest[j] ?? turn.identity());
      });
      // The body stands where it is put, turned the way it faces, leaning into a turn.
      group.position.copy(drive.position);
      group.rotation.set(
        (speed - before) * 0.02,
        drive.heading,
        -Math.max(-0.25, Math.min(0.25, turning * speed * 0.05)),
        "YXZ",
      );
      const bob = (child ? 0.03 : 0.02 + 0.025 * run) * Math.cos(phase * 2) * g;
      const drop = (pose?.drop ?? 0) * legs * scale;
      const pelvis = bone("pelvis");
      pelvis?.position
        .copy(frame.local[at("pelvis")] ?? new Vector3())
        .add(new Vector3(0, bob - drop - sink, 0));
      group.updateMatrixWorld(true);
      if (legs < 0.5) sink = ease(sink, settleFeet(body, drive.ground), 10, dt);
      body.hair.update(dt, dt > 0 ? (bob - bobBefore) / dt : 0, turning * 0.1);
      bobBefore = bob;
      const capeBone = bone("cape");
      if (capeBone !== undefined)
        capeBone.rotation.x = spring(
          cape,
          Math.min(1.1, speed * 0.16 + Math.max(0, speed - before) * 0.6),
          dt,
        );
      const hemBone = bone("hem");
      if (hemBone !== undefined) {
        hemBone.rotation.x = spring(
          hem,
          -Math.max(-0.3, Math.min(0.3, (speed - before) * 0.4)) +
            0.05 * sin * walk,
          dt,
        );
        hemBone.rotation.z = 0.06 * cos * walk;
      }
      group.updateMatrixWorld(true);
    },
  };
}
