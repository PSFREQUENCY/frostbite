import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";

import { earthen } from "./ground/earth.ts";
import { many, type Placed } from "./kit/kit.ts";
import { matte } from "./kit/matte.ts";
import { hillAt } from "./hill.ts";
import { fit, pictureOf, setLines, sweep } from "./signs/pen.ts";
import { softBox } from "./kit/matte.ts";

// The trail up Mount WAGMI: a dirt path a little over two metres wide that switchbacks from a trailhead sign at the end of The Old Floe's
// middle street up to the terrace under the sign, with timber steps where it is steep and rope on posts along its sides. It only shows
// the way: the rules let feet walk the whole slope.

// The trail, from the end of the Floe's middle street up the switchbacks to the terrace (metres).
const turns: readonly (readonly [number, number])[] = [
  [360.5, 60],
  [370, 60],
  [381, 64],
  [390, 76],
  [396, 86],
  [404, 82],
  [412, 70],
  [419, 54],
  [424, 42],
  [432, 40],
  [440, 50],
  [446, 64],
  [450, 76],
  [456, 79],
];
export const trail: readonly Vector3[] = new CatmullRomCurve3(
  turns.map(([x, z]) => new Vector3(x, 0, z)),
)
  .getSpacedPoints(170)
  .map((point) => point.setY(hillAt(point.x, point.z)));
export const nearTrail = (x: number, z: number, within: number): boolean =>
  trail.some((point) => Math.hypot(point.x - x, point.z - z) < within);

// The trail's dirt, a ribbon laid on the ground a little over two metres wide.
function path(): Mesh {
  const corners = new Float32Array(trail.length * 6);
  const faces: number[] = [];
  trail.forEach((point, index) => {
    const next = trail[Math.min(trail.length - 1, index + 1)] ?? point;
    const prior = trail[Math.max(0, index - 1)] ?? point;
    const dx = next.x - prior.x;
    const dz = next.z - prior.z;
    const length = Math.hypot(dx, dz) || 1;
    for (const [side, sign] of [
      [0, 1],
      [1, -1],
    ] as const) {
      const x = point.x - (dz / length) * 1.1 * sign;
      const z = point.z + (dx / length) * 1.1 * sign;
      corners.set([x, hillAt(x, z) + 0.08, z], index * 6 + side * 3);
    }
    if (index > 0) {
      const at = index * 2;
      faces.push(at - 2, at - 1, at, at - 1, at + 1, at);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(corners, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, earthen());
  mesh.name = "trail";
  mesh.receiveShadow = true;
  return mesh;
}

const matrix = new Matrix4();
const spin = new Quaternion();
const place = new Vector3();
const scale = new Vector3();
const up = new Vector3(0, 1, 0);
const axis = new Vector3(1, 0, 0);
const way = new Vector3();
// The timber steps, the posts and the rope along the trail.
function rails(): Group {
  const root = new Group();
  const steps: Matrix4[] = [];
  const posts: Matrix4[] = [];
  const ropes: Matrix4[] = [];
  const tops: Record<number, Vector3 | null> = { [-1]: null, 1: null };
  trail.forEach((point, index) => {
    const next = trail[index + 1];
    if (next === undefined) return;
    way.subVectors(next, point);
    const heading = Math.atan2(way.x, way.z);
    const climb = way.y / Math.max(0.1, Math.hypot(way.x, way.z));
    if (index % 3 === 0 && Math.abs(climb) > 0.14) {
      spin.setFromAxisAngle(up, heading);
      steps.push(
        matrix
          .clone()
          .compose(
            place.set(point.x, point.y + 0.05, point.z),
            spin,
            scale.set(1, 1, 1),
          ),
      );
    }
    if (index % 6 !== 0) return;
    for (const side of [-1, 1]) {
      const x = point.x + (way.z / Math.hypot(way.x, way.z)) * 1.45 * side;
      const z = point.z - (way.x / Math.hypot(way.x, way.z)) * 1.45 * side;
      const y = hillAt(x, z);
      posts.push(new Matrix4().makeRotationY(index).setPosition(x, y, z));
      const top = new Vector3(x, y + 0.88, z);
      const prior = tops[side] ?? null;
      if (prior !== null) {
        // The rope hangs between the posts in four short lengths.
        const hung = (part: number): Vector3 =>
          new Vector3()
            .lerpVectors(prior, top, part)
            .setY(
              prior.y +
                (top.y - prior.y) * part -
                Math.sin(part * Math.PI) * 0.13,
            );
        for (let k = 0; k < 4; k += 1) {
          const [from, to] = [hung(k / 4), hung((k + 1) / 4)];
          way.subVectors(to, from);
          const long = way.length();
          spin.setFromUnitVectors(axis, way.clone().normalize());
          ropes.push(
            matrix
              .clone()
              .compose(
                place.addVectors(to, from).multiplyScalar(0.5),
                spin,
                scale.set(long * 1.03, 0.036, 0.036),
              ),
          );
        }
      }
      tops[side] = top;
    }
  });
  const wood = (list: readonly Matrix4[]): Placed[] =>
    list.map((at) => [at, "#ffffff"]);
  root.add(
    many("trailstep", wood(steps), false, 130),
    many("trailpost", wood(posts), false, 130),
  );
  const rope = new InstancedMesh(
    new CylinderGeometry(0.5, 0.5, 1, 7).rotateZ(Math.PI / 2),
    matte({ color: "#c9b07c", roughness: 0.95 }),
    ropes.length,
  );
  rope.name = "trail-rope";
  ropes.forEach((each, index) => rope.setMatrixAt(index, each));
  root.add(rope);
  return root;
}

// The trailhead: a board on two posts at the foot of the trail, facing the city.
function trailhead(): Group {
  const root = new Group();
  root.name = "trailhead";
  const wood = new MeshStandardMaterial({ color: "#6b4a2e", roughness: 0.9 });
  const words = pictureOf(512, 256, (ink, wide, tall) => {
    sweep(ink, ["#80582f", "#5f3e20", "#7a5230"], wide, tall);
    ink.strokeStyle = "rgba(30, 16, 6, 0.35)";
    for (let y = 0; y < tall; y += 9) {
      ink.lineWidth = 1 + (y % 4);
      ink.beginPath();
      ink.moveTo(0, y);
      ink.bezierCurveTo(wide / 3, y + 7, wide / 1.6, y - 6, wide, y + 3);
      ink.stroke();
    }
    ink.strokeStyle = "#f2e6c8";
    ink.lineWidth = 7;
    ink.strokeRect(16, 16, wide - 32, tall - 32);
    ink.fillStyle = "#f6ecd2";
    const title = fit(ink, "MOUNT WAGMI", "Bungee", wide - 80, tall * 0.4);
    setLines(ink, title, "Bungee", wide / 2, tall * 0.38, (line, x, y) =>
      ink.fillText(line, x, y),
    );
    const under = fit(
      ink,
      "Trail to the sign",
      "Pacifico",
      wide - 120,
      tall * 0.22,
      1,
    );
    setLines(ink, under, "Pacifico", wide / 2, tall * 0.7, (line, x, y) =>
      ink.fillText(line, x, y),
    );
  });
  const board = new Mesh(
    softBox(0.1, 1.2, 2.4),
    words === null
      ? wood
      : [wood, wood, wood, wood, wood, wood].map((one, side) =>
          side === 1
            ? new MeshStandardMaterial({ map: words, roughness: 0.9 })
            : one,
        ),
  );
  board.position.set(363, 1.7, 64.2);
  board.name = "trailhead-board";
  for (const z of [63.1, 65.3]) {
    const post = new Mesh(new CylinderGeometry(0.08, 0.08, 2.2, 16), wood);
    post.position.set(363.05, 1.1, z);
    root.add(post);
  }
  root.add(board);
  return root;
}

export function buildTrail(): Group {
  const root = new Group();
  root.name = "trail-all";
  root.add(path(), rails(), trailhead());
  return root;
}
