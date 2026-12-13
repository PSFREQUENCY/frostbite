import { PerspectiveCamera, Ray, Raycaster, Vector2, Vector3 } from "three";

import type { Hit } from "../screen/hit.ts";

// What a point of the screen lands on in the 3D scene: the nearest person (a standing capsule), work (a cylinder round its walls), the
// ground (marched along the ray to where it dips under the land), one of the far peaks, or the sky.
export interface Standing {
  readonly height: number;
  readonly id: number;
  readonly position: Vector3;
}

export interface Building {
  readonly index: number;
  readonly r: number;
  readonly top: number;
  readonly x: number;
  readonly z: number;
}

const caster = new Raycaster();

// The distance along the ray to its closest approach to an upright segment, and how close it gets.
function nearUpright(
  ray: Ray,
  x: number,
  z: number,
  low: number,
  high: number,
): { readonly along: number; readonly apart: number } {
  const steps = 12;
  let best = { along: Infinity, apart: Infinity };
  const point = new Vector3();
  for (let step = 0; step <= steps; step += 1) {
    point.set(x, low + ((high - low) * step) / steps, z);
    const along = Math.max(0, point.clone().sub(ray.origin).dot(ray.direction));
    const apart = ray.at(along, new Vector3()).distanceTo(point);
    if (apart < best.apart) best = { along, apart };
  }
  return best;
}

// A peak's spire where it stands in the scene: the middle of its foot, and how tall and broad it is.
export interface Spire {
  readonly height: number;
  readonly peak: number;
  readonly position: Vector3;
  readonly radius: number;
}

export function pick(
  camera: PerspectiveCamera,
  ndc: Vector2,
  people: readonly Standing[],
  works: readonly Building[],
  ground: (x: number, z: number) => number,
  spires: readonly Spire[] = [],
): { readonly hit: Hit; readonly point: Vector3 | null } {
  caster.setFromCamera(ndc, camera);
  const ray = caster.ray;
  let best: { readonly along: number; readonly hit: Hit } | null = null;
  for (const one of people) {
    const near = nearUpright(
      ray,
      one.position.x,
      one.position.z,
      one.position.y,
      one.position.y + one.height,
    );
    if (near.apart < 0.45 && (best === null || near.along < best.along))
      best = { along: near.along, hit: { id: one.id, kind: "person" } };
  }
  for (const work of works) {
    const near = nearUpright(
      ray,
      work.x,
      work.z,
      ground(work.x, work.z),
      work.top,
    );
    if (near.apart < work.r && (best === null || near.along < best.along - 1))
      best = { along: near.along, hit: { index: work.index, kind: "work" } };
  }
  // The ground: march out along the ray until it is under the land, then halve back to the crossing.
  let previous = 0;
  for (let along = 0.5; along < 400; along += along < 40 ? 0.5 : 4) {
    const p = ray.at(along, new Vector3());
    if (p.y > ground(p.x, p.z)) {
      previous = along;
      continue;
    }
    let low = previous;
    let high = along;
    for (let step = 0; step < 12; step += 1) {
      const middle = (low + high) / 2;
      const q = ray.at(middle, new Vector3());
      if (q.y > ground(q.x, q.z)) low = middle;
      else high = middle;
    }
    const point = ray.at(high, new Vector3());
    if (best !== null && best.along < high) return { hit: best.hit, point };
    return { hit: { kind: "ground" }, point };
  }
  // Past the land in reach, the sky, unless the line runs into one of the far spires.
  const spire = spires.find((one) => {
    const { x, y, z } = one.position;
    return nearUpright(ray, x, z, y, y + one.height).apart < one.radius;
  });
  if (best === null && spire !== undefined)
    return { hit: { kind: "peak", peak: spire.peak }, point: null };
  return { hit: best?.hit ?? { kind: "sky" }, point: null };
}
