import { clampTo, type Pose, type Rig } from "./rig.ts";
import { applyPose } from "./rig.ts";
import { Vector3 } from "three";

// Movements nobody was recorded doing, put together by hand joint by joint: being knocked back or on, going down on the seat of the
// trousers or on hands and knees and getting up again, leaping clear of a car, holding a sign up, riding a board. Each is a few poses and
// the times they are reached; between them everything eases. Whatever is lowest rests on the ground (or is in the air by `up`), so
// a body that falls lands on what it falls on, and one getting up pushes itself up from there.
export interface Key {
  readonly at: number;
  readonly pose: Pose;
  // The whole body turned about its hips: forward onto the face (below zero, onto the back), and over to its left (above zero).
  readonly pitch?: number;
  readonly roll?: number;
  readonly turn?: number;
  // How far whatever is lowest is off the ground (metres).
  readonly up?: number;
}
export interface Act {
  readonly keys: readonly Key[];
  readonly loop?: boolean;
}
type Root = "pitch" | "roll" | "turn" | "up";
const roots: readonly Root[] = ["pitch", "roll", "turn", "up"];

// How long an act takes (seconds).
export const lastsOf = (act: Act): number => act.keys.at(-1)?.at ?? 0;

interface Found {
  readonly pose: Record<string, number>;
  readonly root: Record<Root, number>;
}
const channels = new Map<Act, readonly string[]>();
const channelsOf = (act: Act): readonly string[] => {
  const known = channels.get(act) ?? [
    ...new Set(act.keys.flatMap(({ pose }) => Object.keys(pose))),
  ];
  channels.set(act, known);
  return known;
};
// A value on its way through the poses, never past one it is to reach: the slope at each is none where it turns back.
function through(
  before: number,
  from: number,
  to: number,
  after: number,
  part: number,
  spans: readonly [number, number, number],
): number {
  const slope = (a: number, b: number, c: number, sa: number, sb: number) => {
    const [one, two] = [(b - a) / sa, (c - b) / sb];
    return one * two <= 0 ? 0 : (2 * one * two) / (one + two);
  };
  const [sa, sb, sc] = spans;
  const m0 = slope(before, from, to, sa, sb) * sb;
  const m1 = slope(from, to, after, sb, sc) * sb;
  const t = part;
  const [t2, t3] = [t * t, t * t * t];
  return (
    (2 * t3 - 3 * t2 + 1) * from +
    (t3 - 2 * t2 + t) * m0 +
    (-2 * t3 + 3 * t2) * to +
    (t3 - t2) * m1
  );
}

// The pose an act has reached `seconds` in: a loop goes round, one that ends holds its last.
export function reached(act: Act, seconds: number): Found {
  const { keys, loop = false } = act;
  const lasts = lastsOf(act);
  const at = loop
    ? ((seconds % lasts) + lasts) % lasts
    : Math.min(Math.max(0, seconds), lasts);
  const next = Math.max(
    1,
    keys.findIndex((key) => key.at > at),
  );
  const last = at >= lasts ? keys.length - 1 : next;
  const pick = (k: number): Key | undefined =>
    loop
      ? keys[k < 0 ? keys.length - 2 : k >= keys.length ? 1 : k]
      : keys[Math.min(keys.length - 1, Math.max(0, k))];
  const [a, b, c, d] = [last - 2, last - 1, last, last + 1].map(pick);
  const [from, to] = [b?.at ?? 0, c?.at ?? 1];
  const span = Math.max(0.01, to - from);
  const part = Math.min(1, (at - from) / span);
  const spans = [
    Math.max(0.05, last > 1 ? from - (a?.at ?? 0) : span),
    span,
    Math.max(0.05, last < keys.length - 1 ? (d?.at ?? 0) - to : span),
  ] as const;
  const mix = (of: (key: Key | undefined) => number): number =>
    through(of(a), of(b), of(c), of(d), part, spans);
  const pose: Record<string, number> = {};
  for (const name of channelsOf(act))
    pose[name] = clampTo(
      name,
      mix((key) => {
        const set: Readonly<Record<string, number | undefined>> =
          key?.pose ?? {};
        return set[name] ?? 0;
      }),
    );
  const [pitch, roll, turn, up] = roots.map((name) =>
    mix((key) => key?.[name] ?? 0),
  );
  return {
    pose,
    root: { pitch: pitch ?? 0, roll: roll ?? 0, turn: turn ?? 0, up: up ?? 0 },
  };
}

// What of a body can touch the ground: a joint, a point by it in its own frame, and how thick the body is there. (The feet's own heights
// come from how they stand, `standing`.)
const touching: readonly (readonly [string, Vector3, number])[] = [
  ["pelvis", new Vector3(0, -0.03, -0.03), 0.115],
  ["spine2", new Vector3(0, 0, -0.02), 0.11],
  ["chest", new Vector3(0, 0.05, 0), 0.12],
  ["head", new Vector3(0, 0.1, 0), 0.105],
  ...(["L", "R"] as const).flatMap(
    (side) =>
      [
        [`knee${side}`, new Vector3(0, 0, 0.01), 0.055],
        [`shoulder${side}`, new Vector3(), 0.06],
        [`elbow${side}`, new Vector3(), 0.04],
        [`wrist${side}`, new Vector3(0, -0.03, 0), 0.03],
        [`wrist${side}`, new Vector3(0, -0.15, 0), 0.015],
      ] as const,
  ),
];
const feet = ["ankleL", "ankleR", "toesL", "toesR"] as const;
const found = new Vector3();
const standing = new WeakMap<Rig, Readonly<Record<string, number>>>();
function soles(rig: Rig): Readonly<Record<string, number>> {
  const known = standing.get(rig);
  if (known !== undefined) return known;
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  applyPose(rig, {});
  rig.root.updateMatrixWorld(true);
  const made = Object.fromEntries(
    feet.map((name) => [
      name,
      found.setFromMatrixPosition(rig.joint(name).matrixWorld).y,
    ]),
  );
  standing.set(rig, made);
  return made;
}

// Puts a body into an act, `seconds` in: its hips over the middle, and whatever is lowest on the ground.
export function perform(rig: Rig, act: Act, seconds: number, open: Pose): void {
  const own = soles(rig);
  const { pose, root } = reached(act, seconds);
  applyPose(rig, { ...open, ...pose });
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(root.pitch, root.turn, root.roll, "YXZ");
  rig.root.updateMatrixWorld(true);
  let low = Infinity;
  for (const [name, at, thick] of touching)
    low = Math.min(
      low,
      found.copy(at).applyMatrix4(rig.joint(name).matrixWorld).y - thick,
    );
  for (const name of feet)
    low = Math.min(
      low,
      found.setFromMatrixPosition(rig.joint(name).matrixWorld).y -
        (own[name] ?? 0.05),
    );
  const hips = found.setFromMatrixPosition(rig.joint("pelvis").matrixWorld);
  rig.root.position.set(-hips.x, root.up - low, -hips.z);
  rig.root.updateMatrixWorld(true);
}
