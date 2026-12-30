import { Color, type InstancedMesh, Object3D, Vector3 } from "three";

import type { Tone } from "../palette.ts";
import { coils, fineness, type Plenty, shapes, type Spring } from "./clouds.ts";
import { growing, type Root, type Scalp } from "./roots.ts";
import { chance, drawLocks, type Lock, strandLook } from "./strands.ts";

// An Afro-hawk: a ridge of coils grown from the roots along the middle of the head, from the brow to the nape, tallest over the crown and
// leaning a little wider the higher it goes, over sides cropped close (`closeHair`). It sways on a joint of its own, a little behind her.
const wide = 1.25;
const count = 2400;
// Near black, warm where the light is on its ends.
const dye = [new Color("#0d0604"), new Color("#4a2415")] as const;

// How tall it stands over a root, in the head's own measure: rising from the hairline to the crown, and falling to the nape.
export function tallAt(root: Root, scalp: Scalp): number {
  const e = scalp.unit;
  const way = Math.atan2(
    root.at.z - scalp.centre.z,
    root.at.y - scalp.centre.y,
  );
  // (0 is straight up; the brow is before, the nape behind.)
  const rise = Math.cos(Math.min(Math.abs(way + 0.3), 2.2) * 0.62);
  return e * (0.6 + 3.7 * Math.max(0, rise) ** 1.6);
}

// The roots a diadem leaves free: before the crown of the head it sits just inside the hairline, and nothing grows up through it.
export function undercrown(scalp: Scalp): Scalp {
  const { centre, roots, unit } = scalp;
  return {
    ...scalp,
    roots: roots.filter(({ at, deep }) => {
      const before = (at.z - centre.z) / unit;
      return before < -0.9 || deep < 0.16 || deep > 1.35;
    }),
  };
}

export function hawk(
  head: Object3D,
  scalp: Scalp,
  tone: Tone,
  plenty: Plenty,
): { drawn: readonly InstancedMesh[]; springs: readonly Spring[] } {
  const e = scalp.unit;
  const joint = new Object3D();
  joint.name = "afro-hawk";
  const rest = scalp.centre.clone();
  joint.position.copy(rest);
  head.add(joint);
  const roots = scalp.roots.filter(
    ({ at, deep }) => Math.abs(at.x) < e * wide && deep > 0.12,
  );
  const look = strandLook(
    {
      dye,
      galaxy: { value: 0 },
      pull: { value: new Vector3() },
      spread: { value: new Vector3(e * 2.4, e * 7, e * 6) },
      thick: fineness(plenty.detail)[2],
    },
    tone,
  );
  const want = Math.round(count * plenty.amount);
  const locks = Array.from({ length: want }, (_, n): Lock | null => {
    const root = roots[Math.floor(chance(n * 1.31 + 2) * roots.length)];
    if (root === undefined) return null;
    const side = root.at.x / (e * wide);
    // Lower toward its sides, so it is round along the top; most of it near its outside.
    const tall =
      tallAt(root, scalp) *
      Math.sqrt(Math.max(0.12, 1 - side * side * 0.8)) *
      (0.94 + 0.12 * chance(n + 3));
    const far = chance(n + 4) ** 0.8;
    const out = root.out.clone();
    // It stands up from the brow, never out over her face.
    if (out.z > 0) out.z *= 0.12;
    out.x = side * 0.22;
    out.normalize();
    const at = root.at
      .clone()
      .sub(rest)
      .addScaledVector(out, tall * far);
    at.x += (chance(n + 5) - 0.5) * e * 0.5;
    const along = out
      .clone()
      .add(
        new Vector3(
          (chance(n + 6) - 0.5) * 1.1 + side * 0.3,
          chance(n + 7) - 0.4,
          chance(n + 8) - 0.5,
        ),
      )
      .normalize();
    return {
      matrix: growing(
        at,
        along,
        new Vector3(0, -1, 0),
        chance(n + 9) * 5,
        0.62 + 0.5 * chance(n + 10),
      ),
      own: [
        0.2 + 0.8 * far,
        chance(n + 11),
        chance(n + 12) ** 1.5,
        chance(n + 13),
      ],
    };
  }).filter((lock) => lock !== null);
  const drawn = drawLocks(shapes(coils, plenty.detail, 23), look, locks);
  joint.add(...drawn);
  return { drawn, springs: [{ joint, rest }] };
}
