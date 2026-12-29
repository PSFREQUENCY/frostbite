import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  Vector3,
} from "three";

import type { Tone } from "../palette.ts";
import { fineness, type Plenty } from "./clouds.ts";
import type { Style } from "./cuts.ts";
import type { Root, Scalp } from "./roots.ts";
import { chance, strandLook } from "./strands.ts";

// Hair that falls: straight, waved, cropped or cut to the jaw. Each lock starts at a root, is combed the way its style says, lies on the
// skull as far as there is skull under it, and hangs from there, clear of the face, the neck and the shoulders. Lengths and widths are in
// half the space between the eyes, like the rest of a head.
const steps = 11;
const down = new Vector3(0, -1, 0);

// The skull as an egg about its middle, measured from where the hair grows.
const skullOf = ({ centre, roots }: Scalp): Vector3 =>
  roots.reduce((most, { at }) => {
    most.x = Math.max(most.x, Math.abs(at.x - centre.x));
    most.y = Math.max(most.y, at.y - centre.y);
    most.z = Math.max(most.z, Math.abs(at.z - centre.z));
    return most;
  }, new Vector3());

// A lock's path from its root, `steps` pieces long, about the joint of the head.
export function fall(
  { at, out }: Root,
  scalp: Scalp,
  skull: Vector3,
  how: Style,
  luck: number,
): readonly Vector3[] {
  const e = scalp.unit;
  const { centre } = scalp;
  const from = at.clone().sub(centre);
  const front = from.z > e * 1.1 && Math.abs(from.x) < e * 2.1;
  const fringe = how.fringe > 0 && front;
  const long =
    (fringe ? how.fringe : how.long) *
    e *
    (0.86 + 0.2 * chance(luck + 0.7)) *
    // Cropped at the nape and the sides, where it is short.
    (how.long < 3.5
      ? 0.32 +
        0.68 *
          Math.min(1, Math.max(0, (from.y / e - 0.4) / 1.6)) *
          (1 - 0.45 * Math.min(1, Math.abs(from.x) / skull.x))
      : 1);
  const side = Math.sign(from.x - how.part * e) || 1;
  const short = how.long < 3.5;
  const flank = Math.min(1, Math.abs(from.x) / skull.x) ** 2;
  const way = fringe
    ? new Vector3(from.x * 0.6, -0.4, e * 2)
    : short
      ? // Over the top as it is combed, and down the sides.
        new Vector3(
          side * how.comb[0] * (1 - flank),
          -1.1 * flank,
          -how.comb[1] * (1 - 0.6 * flank) - 0.15,
        )
      : new Vector3(side * how.comb[0], -0.35, -how.comb[1]);
  way.addScaledVector(out, -way.dot(out)).normalize();
  // How far off the skull it lies: the hair under it, and how much it is meant to stand.
  const off =
    1.03 +
    (short ? 0.03 : 0.1) * chance(luck + 0.2) +
    how.lift * (0.5 + 0.5 * chance(luck)) * (short ? 1 - flank : 1);
  // The egg the root itself is on, which is a little inside the skull's at the temples and the nape.
  const own = Math.hypot(
    from.x / skull.x,
    Math.max(0, from.y) / skull.y,
    from.z / skull.z,
  );
  const path = [at.clone()];
  const place = from.clone();
  const piece = long / steps;
  for (let k = 1; k <= steps; k += 1) {
    const t = k / steps;
    way.addScaledVector(down, short ? 0.09 : 0.55 + 0.5 * t).normalize();
    place.addScaledVector(way, piece);
    // Along the skull while there is skull beside it, never into it and never far from it; below that, straight down from its widest.
    const clear =
      (short ? own : own + (1 - own) * Math.min(1, t * 2.5)) +
      (off - 1) * Math.min(1, 0.35 + t * 2);
    const high = Math.max(0, place.y) / skull.y;
    const beside = Math.hypot(place.x / skull.x, place.z / skull.z);
    const from_ = Math.hypot(beside, high);
    if (from_ < clear || (!short && from_ > clear) || (short && t > 0.5)) {
      const by = clear / Math.max(1e-3, from_);
      const back = path[path.length - 1] ?? at;
      if (place.y > -skull.y * 0.75) {
        place.x *= by;
        place.z *= by;
        if (place.y > 0) place.y *= by;
      }
      if (place.y > 0) way.copy(place).add(centre).sub(back).normalize();
    }
    // Clear of the face: beside it, or no lower than the brow.
    if (!fringe && !short && place.z > e * 0.3 && place.y < e * 2.5) {
      const over = Math.max(0, place.y) / (e * 2.5);
      const wide =
        Math.min(skull.x, e * (2.65 + 0.25 * chance(luck + 0.4))) *
        Math.sqrt(1 - over * over);
      if (Math.abs(place.x) < wide) place.x = side * wide;
      if (place.y < e) place.z = Math.min(place.z, e * 0.9);
    }
    // Round the neck, and over the shoulders rather than through them.
    if (place.y < -skull.y * 0.7) {
      const [nx, nz] = [place.x, place.z + e * 0.6];
      const round = Math.max(1e-4, Math.hypot(nx, nz));
      const wide = e * (2.05 + Math.max(0, -place.y / e - 4.2) * 0.5);
      if (round < wide) {
        place.x = (nx / round) * wide;
        place.z = (nz / round) * wide - e * 0.6;
      }
    }
    path.push(place.clone().add(centre));
  }
  return path;
}

export interface Flowing {
  readonly drawn: InstancedMesh;
  // How much of it is drawn (0 to 1), for someone far off.
  thin(share: number): void;
}

export function flowing(
  scalp: Scalp,
  how: Style,
  tone: Tone,
  plenty: Plenty,
): Flowing {
  const skull = skullOf(scalp);
  const e = scalp.unit;
  const strands = plenty.detail < 1 ? 3 : how.long < 3.5 ? 3 : 7;
  const at: number[] = [];
  const along: number[] = [];
  const edge: number[] = [];
  const lock: number[] = [];
  const index: number[] = [];
  const ahead = new Vector3();
  const across = new Vector3();
  const short = how.long < 3.5;
  const every = plenty.detail < 1 ? 5 : short ? 1 : 3;
  // Taken in no order, so that a share of them is a thinner head of hair and not a bald patch.
  const roots = scalp.roots
    .map((root, k) => ({ k, luck: chance(k * 2.3), root }))
    .filter(({ k, root }) => k % every === 0 && root.deep > 0.02)
    .filter(({ luck }) => luck <= plenty.amount)
    .sort((a, b) => a.luck - b.luck);
  for (const { k, root } of roots) {
    const path = fall(root, scalp, skull, how, k);
    // Close to the hairline it is finer and lighter.
    const rim = Math.min(1, 0.35 + root.deep * 0.5);
    for (let s = 0; s < strands; s += 1) {
      const own = k * 7 + s * 1.9;
      const [dx, dy, dz] = [1, 2, 3].map((n) => chance(own + n) - 0.5);
      const spread = e * (short ? 0.5 : 0.62);
      const turn = chance(own + 4) * 0.7 + chance(k + 0.3) * 2.4;
      for (let step = 0; step <= steps; step += 1) {
        const t = step / steps;
        const here = path[step] ?? root.at;
        ahead
          .copy(path[Math.min(steps, step + 1)] ?? here)
          .sub(path[Math.max(0, step - 1)] ?? here)
          .normalize();
        across.set(ahead.z, 0, -ahead.x).normalize();
        const bend =
          Math.sin(t * (2.4 + how.long * 0.75) + turn) *
          how.wave *
          e *
          Math.min(1, t * 2);
        const gather = 0.45 + 0.55 * Math.min(1, t * 2);
        const base = at.length / 3;
        for (const lip of [-1, 1]) {
          at.push(
            here.x + (dx ?? 0) * spread * gather + across.x * bend,
            here.y + (dy ?? 0) * spread * gather * 0.5,
            here.z + (dz ?? 0) * spread * gather + across.z * bend,
          );
          along.push(ahead.x, ahead.y, ahead.z);
          edge.push(lip, t);
          lock.push(
            0.35 + 0.65 * chance(own + 5) * rim,
            chance(own + 6),
            0,
            chance(own + 7),
          );
        }
        if (step < steps)
          index.push(base, base + 1, base + 3, base, base + 3, base + 2);
      }
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(at, 3));
  shape.setAttribute("normal", new Float32BufferAttribute(along, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(edge, 2));
  shape.setAttribute("lock", new Float32BufferAttribute(lock, 4));
  shape.setIndex(index);
  const drawn = new InstancedMesh(
    shape,
    strandLook(
      {
        dye: [new Color(how.dye[0]), new Color(how.dye[1])],
        galaxy: { value: 0 },
        grey: how.grey,
        pull: { value: new Vector3() },
        spread: { value: new Vector3(1, 1, 1) },
        thick:
          fineness(plenty.detail)[2] *
          (plenty.detail < 1 ? 1.2 : short ? 0.75 : 1.05),
      },
      tone,
    ),
    1,
  );
  drawn.setMatrixAt(0, new Matrix4());
  drawn.frustumCulled = false;
  drawn.name = "locks";
  const strand = steps * 6 * strands;
  const whole = index.length / strand;
  return {
    drawn,
    thin: (share) =>
      shape.setDrawRange(0, Math.max(1, Math.round(whole * share)) * strand),
  };
}

// A few thick locks of the same hair, for a crowd: where each runs, and how wide it is.
export function locksOf(
  scalp: Scalp,
  how: Style,
  many: number,
): readonly (readonly Vector3[])[] {
  const skull = skullOf(scalp);
  const every = Math.max(1, Math.floor(scalp.roots.length / many));
  return scalp.roots
    .filter((root, k) => k % every === 0 && root.deep > 0.02)
    .map((root, k) => fall(root, scalp, skull, how, k));
}
