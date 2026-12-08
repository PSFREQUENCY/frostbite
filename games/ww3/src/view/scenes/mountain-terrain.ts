import {
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  Mesh,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from "three";

import { summit, trail } from "../../rules/road/climb.ts";
import { clay, glow } from "../clay.ts";

// The ground of Mt. WAGMI: a real hill standing off the town to the north-west, its face turned to the town. A broad rise with ridges and
// gullies worked into it (dark grass at its foot, dry brush up its sides, bare rock at its crown), and a dirt trail switchbacking up the
// face, lit along its edges, to the foot of the huge WAGMI letters near the top. Positions on the hill are `u` (out from the crown
// toward the town) and `v` (across the face, to the right as the town sees it).

export const mountainAt = { x: -84, z: -112 } as const;
const reach = Math.hypot(mountainAt.x, mountainAt.z);
// The way the face looks (toward the town), and across it.
export const face = { x: -mountainAt.x / reach, z: -mountainAt.z / reach };
export const across = { x: face.z, z: -face.x };
const radius = 60;
export const crown = 34;

// The hill's height at a point of the town's ground (just under the ground outside its foot).
export function heightAt(x: number, z: number): number {
  const dx = x - mountainAt.x;
  const dz = z - mountainAt.z;
  const u = dx * face.x + dz * face.z;
  const v = dx * across.x + dz * across.z;
  const t = Math.hypot(u + 4, v * 0.9) / radius;
  if (t >= 1) return -0.05;
  const rise = (1 - t * t) ** 2;
  const ridges =
    2.4 * Math.sin(u * 0.19 + 1.3) * Math.sin(v * 0.16 + 0.4) +
    1.3 * Math.sin(u * 0.43 + v * 0.29) +
    0.7 * Math.sin(v * 0.61 - u * 0.22);
  return crown * rise + ridges * Math.sqrt(rise) - 0.05;
}

// A point on the hill from (u, v), at ground height plus `lift`.
export function onHill(u: number, v: number, lift = 0): Vector3 {
  const x = mountainAt.x + face.x * u + across.x * v;
  const z = mountainAt.z + face.z * u + across.z * v;
  return new Vector3(x, heightAt(x, z) + lift, z);
}

// The trail's switchbacks, from its foot to the letters (u, v).
const bends: readonly (readonly [number, number])[] = [
  [55, 0],
  [46, 13],
  [37, -11],
  [29, 11],
  [22, -7],
  [19, 0],
];
const legs = bends.slice(1).map((to, at) => {
  const from = bends[at] ?? to;
  return { from, length: Math.hypot(to[0] - from[0], to[1] - from[1]), to };
});
const length = legs.reduce((sum, leg) => sum + leg.length, 0);

// Where on the trail a climb is, `at` of 0 to 2000 (up to the letters at 1000, then back down the same way).
export function trailPoint(at: number, lift = 0.2): Vector3 {
  const up = at <= summit ? at / summit : (trail - at) / summit;
  let left = Math.max(0, Math.min(1, up)) * length;
  for (const leg of legs) {
    if (left <= leg.length || leg === legs.at(-1)) {
      const f = leg.length > 0 ? Math.min(1, left / leg.length) : 0;
      return onHill(
        leg.from[0] + (leg.to[0] - leg.from[0]) * f,
        leg.from[1] + (leg.to[1] - leg.from[1]) * f,
        lift,
      );
    }
    left -= leg.length;
  }
  return onHill(19, 0, lift);
}

const shades = [
  [0, "#24302a"],
  [0.12, "#34503a"],
  [0.4, "#6a6a44"],
  [0.68, "#7a6a58"],
  [1, "#8c8478"],
] as const;
const shadeAt = (height: number, into: Color): Color => {
  const f = Math.max(0, height / crown);
  let below: readonly [number, string] = shades[0];
  for (const above of shades) {
    if (f <= above[0]) {
      const span = above[0] - below[0];
      return into
        .set(below[1])
        .lerp(new Color(above[1]), span > 0 ? (f - below[0]) / span : 0);
    }
    below = above;
  }
  return into.set(below[1]);
};

// The hill itself: one sheet of ground raised by `heightAt`, shaded by height.
export function hillGround(): Mesh {
  const size = radius * 2.1;
  const sheet = new PlaneGeometry(size, size, 96, 96);
  sheet.rotateX(-Math.PI / 2);
  const points = sheet.getAttribute("position");
  const colours = new Float32Array(points.count * 3);
  const shade = new Color();
  for (let n = 0; n < points.count; n += 1) {
    const x = points.getX(n) + mountainAt.x;
    const z = points.getZ(n) + mountainAt.z;
    const y = heightAt(x, z);
    points.setY(n, y);
    shadeAt(y, shade).toArray(colours, n * 3);
  }
  sheet.setAttribute("color", new BufferAttribute(colours, 3));
  sheet.computeVertexNormals();
  const hill = new Mesh(
    sheet,
    clay("#ffffff", { prints: 0.08, vertexColors: true }),
  );
  hill.position.set(mountainAt.x, 0, mountainAt.z);
  hill.receiveShadow = true;
  return hill;
}

// The trail: a strip of dirt laid on the ground up the switchbacks, and small lights along its edges.
export function trailStrip(): {
  readonly strip: Mesh;
  readonly lights: InstancedMesh;
} {
  const steps = 200;
  const points = Array.from({ length: steps + 1 }, (_, n) =>
    trailPoint((n / steps) * summit, 0),
  );
  const corners = new Float32Array((steps + 1) * 6);
  const order: number[] = [];
  const lights = new InstancedMesh(
    new SphereGeometry(0.12, 6, 4),
    glow("#f2c74a", 2.2),
    Math.floor(steps / 4) + 1,
  );
  const place = new Object3D();
  points.forEach((point, n) => {
    const ahead = points[Math.min(steps, n + 1)] ?? point;
    const behind = points[Math.max(0, n - 1)] ?? point;
    const way = ahead.clone().sub(behind).setY(0).normalize();
    const side = new Vector3(-way.z, 0, way.x).multiplyScalar(1.1);
    [-1, 1].forEach((edge, k) => {
      const x = point.x + side.x * edge;
      const z = point.z + side.z * edge;
      corners.set([x, heightAt(x, z) + 0.18, z], (n * 2 + k) * 3);
    });
    if (n < steps)
      order.push(n * 2, n * 2 + 1, n * 2 + 2, n * 2 + 1, n * 2 + 3, n * 2 + 2);
    if (n % 4 === 0) {
      const edge = n % 8 === 0 ? 1.25 : -1.25;
      const x = point.x + (side.x / 1.1) * edge;
      const z = point.z + (side.z / 1.1) * edge;
      place.position.set(x, heightAt(x, z) + 0.35, z);
      place.updateMatrix();
      lights.setMatrixAt(n / 4, place.matrix);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(corners, 3));
  geometry.setIndex(order);
  geometry.computeVertexNormals();
  const strip = new Mesh(geometry, clay("#b89a6a", { prints: 0.2 }));
  strip.receiveShadow = true;
  return { lights, strip };
}
