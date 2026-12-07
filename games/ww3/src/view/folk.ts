import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  SphereGeometry,
  type BufferGeometry,
} from "three";

import { clay } from "./clay.ts";

// Townsfolk: clay people in bright clothes who make a place feel lived in, each jointed like the wrestlers (a head that turns, a body
// that leans and bobs, arms that swing from the shoulder and bend at the elbow, legs that stride from the hip and bend at the knee, and
// feet). Each walks a line back and forth (a pavement, an aisle), stops now and then to look at something, chats with a wave, and
// breathes while standing. Every part is one instanced mesh for all of them, so a busy street costs the same few draws as an empty one.

export interface Path {
  // Where the line starts and ends (x, z), how fast they walk it (m/s), and how long they stop at each end.
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  readonly speed: number;
  readonly pause: number;
  readonly height?: number;
}

export interface Folk {
  readonly mesh: Group;
  update(time: number): void;
}

const clothes = [
  "#e0464a",
  "#f2c74a",
  "#3fb4e8",
  "#7a5af5",
  "#39c46a",
  "#ff7ab0",
  "#efe3c8",
  "#ff9a3a",
  "#2fd3c7",
];
const trousers = ["#2a2f4a", "#3a2a22", "#1c1c24", "#4a5a7a", "#5a3a5a"];
const skins = [
  "#5a3825",
  "#7a4a2e",
  "#a0673f",
  "#c68a5a",
  "#e2b48c",
  "#3e2618",
];
const hairs = [
  "#1a120c",
  "#2a1a10",
  "#4a3020",
  "#c8a060",
  "#e04a6a",
  "#2a2a3a",
];

// The sizes of a person a metre-and-a-half to six feet tall, before their own scale (metres).
const shin = 0.38;
const thigh = 0.4;
const hipY = shin + thigh + 0.06;
const upperArm = 0.27;
const forearm = 0.25;

// A part that hangs down from its joint: the shape's top is at the joint.
function hanging(radius: number, length: number): BufferGeometry {
  const made = new CapsuleGeometry(
    radius,
    Math.max(0.01, length - radius * 2),
    3,
    8,
  );
  made.translate(0, -length / 2, 0);
  return made;
}

interface Part {
  readonly mesh: InstancedMesh;
  readonly per: number;
}

export function createFolk(paths: readonly Path[], seed: number): Folk {
  const group = new Group();
  const count = Math.max(1, paths.length);
  const part = (
    shape: BufferGeometry,
    per: number,
    colourOf: (index: number) => string,
  ): Part => {
    const mesh = new InstancedMesh(
      shape,
      clay("#ffffff", { prints: 0.03 }),
      count * per,
    );
    mesh.castShadow = true;
    mesh.count = paths.length * per;
    const colour = new Color();
    for (let index = 0; index < paths.length; index += 1)
      for (let side = 0; side < per; side += 1)
        mesh.setColorAt(index * per + side, colour.set(colourOf(index)));
    group.add(mesh);
    return { mesh, per };
  };
  const pick = (list: readonly string[], index: number, step: number): string =>
    list[(index * step + seed) % list.length] ?? "#ffffff";
  const shirt = (index: number): string => pick(clothes, index, 7);
  const legs = (index: number): string => pick(trousers, index, 3);
  const skin = (index: number): string => pick(skins, index, 5);
  const hairOf = (index: number): string => pick(hairs, index, 11);
  const body = part(new CapsuleGeometry(0.16, 0.3, 4, 10), 1, shirt);
  const hips = part(new CapsuleGeometry(0.14, 0.08, 3, 8), 1, legs);
  const head = part(new SphereGeometry(0.12, 12, 10), 1, skin);
  const hair = part(
    new SphereGeometry(0.125, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
    1,
    hairOf,
  );
  const arms = part(hanging(0.055, upperArm), 2, shirt);
  const hands = part(hanging(0.048, forearm), 2, skin);
  const thighs = part(hanging(0.075, thigh), 2, legs);
  const shins = part(hanging(0.062, shin), 2, legs);
  const feet = part(new BoxGeometry(0.1, 0.07, 0.2), 2, () => "#1a1418");
  const root = new Matrix4();
  const joint = new Matrix4();
  const turn = new Matrix4();
  const out = new Matrix4();
  const put = (
    at: Part,
    index: number,
    side: number,
    matrix: Matrix4,
  ): void => {
    at.mesh.setMatrixAt(index * at.per + side, matrix);
  };
  // A limb: from the root, to its joint at (x, y, z), swung forward by `swing` and out by `spread`; then its lower half from the end
  // of the upper, bent by `bend`. Puts both halves and returns the lower half's matrix.
  const limb = (
    upper: Part,
    lower: Part,
    index: number,
    side: number,
    at: readonly [number, number, number],
    length: number,
    swing: number,
    spread: number,
    bend: number,
  ): Matrix4 => {
    joint.makeTranslation(at[0], at[1], at[2]);
    turn.makeRotationZ(spread);
    joint.multiply(turn);
    turn.makeRotationX(swing);
    joint.multiply(turn);
    out.multiplyMatrices(root, joint);
    put(upper, index, side, out);
    turn.makeTranslation(0, -length, 0);
    joint.multiply(turn);
    turn.makeRotationX(bend);
    joint.multiply(turn);
    out.multiplyMatrices(root, joint);
    put(lower, index, side, out);
    return out;
  };
  return {
    mesh: group,
    update(time) {
      paths.forEach((path, index) => {
        const [ax, az] = path.from;
        const [bx, bz] = path.to;
        const length = Math.max(0.1, Math.hypot(bx - ax, bz - az));
        const walk = length / path.speed;
        const cycle = (walk + path.pause) * 2;
        const t = (time + index * 2.3 + seed) % cycle;
        const leg =
          t < walk
            ? t / walk
            : t < walk + path.pause
              ? 1
              : t < walk * 2 + path.pause
                ? 1 - (t - walk - path.pause) / walk
                : 0;
        const moving =
          t < walk || (t >= walk + path.pause && t < walk * 2 + path.pause);
        const back = t >= walk + path.pause && t < cycle - path.pause;
        const size = 0.82 + ((index * 13) % 7) * 0.05;
        const stride = time * path.speed * 5.2 + index;
        const s = moving ? Math.sin(stride) : 0;
        const bob = moving
          ? Math.abs(Math.cos(stride)) * 0.04
          : Math.sin(time * 1.6 + index) * 0.006;
        // Standing: looking about, and every so often a wave to someone.
        const look = moving ? 0 : Math.sin(time * 0.7 + index) * 0.6;
        const waving = !moving && Math.sin(time * 0.9 + index * 1.7) > 0.55;
        const yaw =
          Math.atan2(bx - ax, bz - az) + (back ? Math.PI : 0) + look * 0.5;
        root.makeRotationY(yaw);
        root.setPosition(
          ax + (bx - ax) * leg,
          (path.height ?? 0) + bob * size,
          az + (bz - az) * leg,
        );
        turn.makeScale(size, size, size);
        root.multiply(turn);
        joint.makeTranslation(0, hipY, 0);
        out.multiplyMatrices(root, joint);
        put(hips, index, 0, out);
        joint.makeTranslation(0, hipY + 0.33, moving ? 0.03 : 0);
        turn.makeRotationX(moving ? 0.08 : 0);
        joint.multiply(turn);
        out.multiplyMatrices(root, joint);
        put(body, index, 0, out);
        joint.makeTranslation(0, hipY + 0.78, moving ? 0.05 : 0);
        turn.makeRotationY(look);
        joint.multiply(turn);
        out.multiplyMatrices(root, joint);
        put(head, index, 0, out);
        turn.makeTranslation(0, 0.02, 0);
        out.multiply(turn);
        put(hair, index, 0, out);
        for (const side of [0, 1]) {
          const sign = side === 0 ? 1 : -1;
          const swing = s * sign;
          limb(
            thighs,
            shins,
            index,
            side,
            [0.09 * sign, hipY, 0],
            thigh,
            -swing * 0.55,
            0,
            Math.max(0, swing) * 0.9 + 0.05,
          );
          joint.makeTranslation(0, -shin, 0.05);
          out.multiplyMatrices(out, joint);
          put(feet, index, side, out);
          const raised = waving && side === 0;
          limb(
            arms,
            hands,
            index,
            side,
            [0.22 * sign, hipY + 0.5, 0],
            upperArm,
            raised ? -2.6 : swing * 0.5,
            raised ? 0.3 : 0.12 * sign,
            raised
              ? -0.6 + Math.sin(time * 9) * 0.4
              : -0.25 - Math.max(0, swing) * 0.3,
          );
        }
      });
      for (const each of [
        body,
        hips,
        head,
        hair,
        arms,
        hands,
        thighs,
        shins,
        feet,
      ])
        each.mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
