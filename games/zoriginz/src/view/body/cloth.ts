import { BufferGeometry, Vector3 } from "three";

import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";
import type { Look } from "./look.ts";
import { tube, type Ring, type Skin } from "./parts.ts";

// Cloth that hangs from the body and swings: a robe's skirt (its sides follow the legs, its hem the swinging hem joint), a traveller's
// cloak (from the shoulders, following the cape joint, which trails behind on a spring) and a worker's apron. Each sheet is two-sided:
// an outer face and an inner one a few millimetres in, so it is solid from every side with one-sided drawing.
function flipped(geometry: BufferGeometry): BufferGeometry {
  const copy = geometry.clone();
  for (const name of [
    "position",
    "normal",
    "color",
    "rough",
    "skinIndex",
    "skinWeight",
  ]) {
    const attribute = copy.getAttribute(name);
    const size = attribute.itemSize;
    const array = attribute.array;
    for (let triangle = 0; triangle < attribute.count; triangle += 3) {
      for (let k = 0; k < size; k += 1) {
        const a = (triangle + 1) * size + k;
        const b = (triangle + 2) * size + k;
        const kept = array[a] ?? 0;
        array[a] = array[b] ?? 0;
        array[b] = kept;
      }
    }
  }
  const normal = copy.getAttribute("normal");
  for (let index = 0; index < normal.count; index += 1)
    normal.setXYZ(
      index,
      -normal.getX(index),
      -normal.getY(index),
      -normal.getZ(index),
    );
  return copy;
}

function sheet(
  rings: readonly Ring[],
  colour: string,
  arc: readonly [number, number],
  sides: number,
): BufferGeometry[] {
  const outer = tube(rings, colour, 0.92, sides, arc);
  const inner = tube(
    rings.map((ring) => ({
      ...ring,
      rx: ring.rx - 0.005,
      rz: ring.rz - 0.005,
    })),
    colour,
    0.92,
    sides,
    arc,
  );
  return arc[1] - arc[0] >= Math.PI * 2 ? [outer] : [outer, flipped(inner)];
}

export function clothOf(frame: Frame, look: Look): BufferGeometry[] {
  const { legs, torso, width } = frame.proportions;
  const y = (name: string): number => frame.position[at(name)]?.y ?? 0;
  const pieces: BufferGeometry[] = [];
  const pelvis = y("pelvis");
  const knee = y("kneeL");
  const chest = y("chest");
  // Rings are listed from the bottom up, so each ring's frame is upright and an angle of 0 points to the person's left (+x).
  const side = (angle: number): number =>
    Math.cos(angle) >= 0 ? at("hipL") : at("hipR");
  if (look.robe !== null) {
    const hem = knee - 0.2 * legs;
    const rings: Ring[] = [0, 0.25, 0.5, 0.75, 1].map((u) => {
      const t = 1 - u;
      return {
        at: new Vector3(0, hem + (pelvis + 0.03 * torso - hem) * u, -0.01),
        rx: (0.172 + 0.09 * t) * width,
        rz: (0.125 + 0.1 * t) * width,
        skin: (angle): Skin => {
          const hip = 0.72 * t * Math.abs(Math.cos(angle)) ** 0.6;
          return [side(angle), at("hem"), hip, 1 - hip];
        },
      };
    });
    pieces.push(...sheet(rings, look.robe, [0, Math.PI * 2], 18));
  }
  if (look.cape !== null) {
    const bottom = knee + 0.02 * legs;
    const top = chest + 0.14 * torso;
    const rings: Ring[] = [0, 0.3, 0.6, 0.85, 1].map((u) => {
      const t = 1 - u;
      return {
        at: new Vector3(0, bottom + (top - bottom) * u, -0.015 - 0.06 * t),
        rx: (0.2 + 0.05 * t) * width,
        rz: (0.13 + 0.07 * t) * width,
        skin: (): Skin => [
          at("cape"),
          at("chest"),
          Math.min(1, t * 1.4 + 0.1),
          1 - Math.min(1, t * 1.4 + 0.1),
        ],
      };
    });
    pieces.push(
      ...sheet(rings, look.cape, [Math.PI * 1.04, Math.PI * 1.96], 14),
    );
  }
  if (look.apron !== null) {
    const bottom = knee + 0.06 * legs;
    const top = chest + 0.05 * torso;
    const rings: Ring[] = [0, 0.4, 0.7, 1].map((u) => {
      const t = 1 - u;
      return {
        at: new Vector3(0, bottom + (top - bottom) * u, 0.008),
        rx: (0.17 + 0.03 * t) * width,
        rz: (0.13 + 0.03 * t) * width,
        skin: (angle): Skin =>
          u > 0.6
            ? [at("chest"), at("spine2"), 0.6, 0.4]
            : [side(angle), at("pelvis"), 0.5 * t, 1 - 0.5 * t],
      };
    });
    pieces.push(
      ...sheet(rings, look.apron, [Math.PI * 0.22, Math.PI * 0.78], 10),
    );
  }
  return pieces;
}
