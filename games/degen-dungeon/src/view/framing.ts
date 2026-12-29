import type { Pose, Vec } from "./camera.ts";
import { sees, type Body, type Solid, standable } from "./sight.ts";

// Finding a shot its place. A shot is asked for as moments of it: where the camera would like to be and the face it is on. If a wall, a
// shelf or a person is in the way, the whole of it is swung round the face, brought in closer, or both, as little as will do, and the same
// for every moment, so the move is still the move. A camera so placed is never in a wall, and nothing stands between it and the face.
export interface Moment {
  readonly face: Vec;
  readonly from: Vec;
}
// How far a shot is swung (radians), how near it is brought (1 is as asked), and how much higher (metres).
export interface Fix {
  readonly lift: number;
  readonly near: number;
  readonly turn: number;
}
const turns = [
  0,
  0.25,
  -0.25,
  0.5,
  -0.5,
  0.8,
  -0.8,
  1.15,
  -1.15,
  1.6,
  -1.6,
  2.1,
  -2.1,
  2.6,
  -2.6,
  Math.PI,
];
const nears = [1, 0.8, 0.62, 0.48, 0.36];
const fixes: readonly Fix[] = turns
  .flatMap((turn) =>
    nears.flatMap((near) => [0, 0.5].map((lift) => ({ lift, near, turn }))),
  )
  .sort((a, b) => costOf(a) - costOf(b));
function costOf({ lift, near, turn }: Fix): number {
  return Math.abs(turn) + (1 - near) * 1.5 + lift * 0.6;
}

export function placed({ face, from }: Moment, { lift, near, turn }: Fix): Vec {
  const [dx, dy, dz] = [
    (from[0] - face[0]) * near,
    (from[1] - face[1]) * near,
    (from[2] - face[2]) * near,
  ];
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [
    face[0] + dx * cos - dz * sin,
    face[1] + dy + lift,
    face[2] + dx * sin + dz * cos,
  ];
}
export function fixFor(
  moments: readonly Moment[],
  solid: Solid,
  bodies: readonly Body[] = [],
): Fix {
  let best: { readonly fix: Fix; readonly good: number } | null = null;
  for (const fix of fixes) {
    const spots = moments.map((moment) => placed(moment, fix));
    const good = moments.filter((moment, k) => {
      const spot = spots[k] ?? moment.from;
      const last = spots[k - 1];
      return (
        standable(spot, solid, bodies) &&
        sees(moment.face, spot, solid, bodies) &&
        (last === undefined || sees(last, spot, solid))
      );
    }).length;
    if (good === moments.length) return fix;
    if (best === null || good > best.good) best = { fix, good };
  }
  return best?.fix ?? { lift: 0, near: 0.36, turn: 0 };
}
// A pose with its fix, looking where it did.
export const fixed = (pose: Pose, face: Vec, fix: Fix): Pose => ({
  ...pose,
  from: placed({ face, from: pose.from }, fix),
});
// How far a camera can go from a face toward a point before something is in the way: the point itself, or the last clear place on the way.
export function asFar(
  face: Vec,
  to: Vec,
  solid: Solid,
  bodies: readonly Body[] = [],
): Vec {
  for (let part = 1; part > 0.12; part -= 0.06) {
    const at: Vec = [
      face[0] + (to[0] - face[0]) * part,
      face[1] + (to[1] - face[1]) * part,
      face[2] + (to[2] - face[2]) * part,
    ];
    if (standable(at, solid, bodies) && sees(face, at, solid, bodies))
      return at;
  }
  return [
    face[0] + (to[0] - face[0]) * 0.12,
    face[1] + 0.35,
    face[2] + (to[2] - face[2]) * 0.12,
  ];
}
