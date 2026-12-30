import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  TorusGeometry,
  Vector3,
} from "three";

import { matter } from "./people/matter.ts";
import { chance } from "./people/hair/strands.ts";
import type { Scalp } from "./people/hair/roots.ts";

// Miss Mirinda's feathers: three long ones hanging at each ear, and a plume standing in her crown. Each is made barb by barb along its
// shaft, softer and looser toward the quill, and hangs or stands on a spring of its own, so it trails as she turns and settles after her.
interface Cut {
  // How long it is and how wide its vane at the widest (metres), and how far its tip curls over (a share of its length).
  readonly curl: number;
  readonly long: number;
  readonly wide: number;
  readonly barbs: number;
  readonly seed: number;
}
const deepTeal = new Color("#04262f");
const teal = new Color("#0b7f86");
const gilt = new Color("#e8a02c");
const quill = new Color("#f3e3bd");
const steps = 4;

// One feather standing on the origin, up +y, its face to +z, curling back over its length.
export function feather({
  barbs,
  curl,
  long,
  seed,
  wide,
}: Cut): BufferGeometry {
  const at: number[] = [];
  const tone: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const shade = new Color();
  const shaft = (t: number): Vector3 =>
    new Vector3(
      long * 0.05 * Math.sin(t * 2.6),
      long * t * (1 - 0.12 * curl * t * t),
      -long * curl * t ** 2.4 * 0.55,
    );
  const put = (place: Vector3, colour: Color, out: number, up: number) => {
    at.push(place.x, place.y, place.z);
    tone.push(colour.r, colour.g, colour.b);
    uv.push(out, up);
  };
  const across = new Vector3();
  for (const side of [-1, 1])
    for (let k = 0; k < barbs; k += 1) {
      const t = 0.07 + 0.93 * ((k + 0.5 * chance(seed + k)) / barbs);
      // The barbs cling together in locks, with a gap here and there between one lock and the next.
      const lock = Math.floor(t * 9 + chance(seed + side) * 2);
      const loose = chance(seed * 3 + lock * 5 + side) - 0.5;
      const down = Math.max(0, 1 - t / 0.2);
      const reach =
        wide *
        Math.sin(Math.PI * Math.min(1, t ** 0.75 * 0.97 + 0.02)) ** 0.62 *
        (0.9 + 0.2 * chance(seed + k * 7)) *
        (side < 0 ? 1 : 0.82);
      const lean = 0.62 + 0.55 * t + loose * 0.22 - down * 0.5;
      const from = shaft(t);
      const half = ((long * 0.93) / barbs) * (0.62 + 0.25 * down);
      const base = at.length / 3;
      for (let s = 0; s <= steps; s += 1) {
        const o = s / steps;
        const turn = lean + o * 0.42;
        across.set(
          side * Math.cos(turn) * reach * o,
          Math.sin(turn) * reach * o,
          -reach * (0.2 * o + 0.22 * o * o) +
            down * reach * 0.5 * (chance(seed + k * 3) - 0.5) * o,
        );
        shade
          .copy(deepTeal)
          .lerp(teal, Math.min(1, 0.25 + o * 0.5 + t * 0.55))
          .lerp(
            gilt,
            Math.min(1, Math.max(0, (t - 0.6) / 0.3)) ** 1.2 *
              (0.45 + 0.55 * o),
          )
          .multiplyScalar(0.8 + 0.35 * chance(seed + k * 11));
        const thin = half * (1 - 0.72 * o ** 3);
        const place = from.clone().add(across);
        put(place.clone().setY(place.y - thin), shade, o, t);
        put(place.clone().setY(place.y + thin), shade, o, t);
        if (s === steps) continue;
        const n = base + s * 2;
        index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
      }
    }
  // The shaft, four-sided, running out to nothing at the tip.
  const rings = 14;
  const first = at.length / 3;
  for (let r = 0; r <= rings; r += 1) {
    const t = r / rings;
    const middle = shaft(t);
    const thick = long * 0.0085 * (1 - 0.85 * t);
    for (let q = 0; q < 4; q += 1) {
      const a = (q / 4) * Math.PI * 2;
      put(
        middle
          .clone()
          .add(new Vector3(Math.cos(a) * thick, 0, Math.sin(a) * thick)),
        quill,
        0,
        t,
      );
      if (r === rings) continue;
      const [n, m] = [first + r * 4 + q, first + r * 4 + ((q + 1) % 4)];
      index.push(n, n + 4, m, m, n + 4, m + 4);
    }
  }
  const made = new BufferGeometry();
  made.setAttribute("position", new Float32BufferAttribute(at, 3));
  made.setAttribute("color", new Float32BufferAttribute(tone, 3));
  made.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  made.setIndex(index);
  made.computeVertexNormals();
  return made;
}

// Something light on a spring: where it hangs from, the way it would lie at rest (in the space of what it hangs on, or down in the world),
// and how it trails.
interface Trailing {
  readonly group: Group;
  readonly heavy: boolean;
  readonly long: number;
  readonly stiff: number;
  readonly tip: Vector3;
  readonly speed: Vector3;
}
export interface Plumes {
  // Lets them trail behind wherever her head has gone since.
  sway(dt: number): void;
}

const down = new Vector3(0, -1, 0);
export function wearPlumes(
  head: Object3D,
  scalp: Scalp,
  ears: readonly Vector3[],
): Plumes {
  const vane = matter(
    new MeshPhysicalMaterial({
      roughness: 0.5,
      sheen: 0.3,
      sheenColor: "#7ff5e2",
      sheenRoughness: 0.4,
      side: 2,
      vertexColors: true,
    }),
    { value: 1 },
    {
      glow: "totalEmissiveRadiance += diffuseColor.rgb * 0.16;",
      key: "plume",
      laid: true,
      move: `
  float free_ = uv.y * uv.y;
  transformed.z += sin(savageClock * 1.9 + uv.y * 4.0) * 0.006 * free_ + sin(savageClock * 5.3 + uv.y * 17.0 + uv.x * 3.0) * 0.0016 * uv.x;
  transformed.x += sin(savageClock * 1.4 + uv.y * 3.0 + 1.0) * 0.005 * free_;`,
    },
  );
  const metal = new MeshStandardMaterial({
    color: "#e0ab3c",
    envMapIntensity: 1.6,
    metalness: 1,
    roughness: 0.25,
  });
  const trailing: Trailing[] = [];
  const hang = (
    at: Vector3,
    heavy: boolean,
    long: number,
    stiff: number,
  ): Group => {
    const group = new Group();
    group.position.copy(at);
    head.add(group);
    trailing.push({
      group,
      heavy,
      long,
      speed: new Vector3(),
      stiff,
      tip: new Vector3(Number.NaN),
    });
    return group;
  };
  const drawn = (cut: Cut): Mesh => {
    const mesh = new Mesh(feather(cut), vane);
    mesh.castShadow = true;
    return mesh;
  };
  ears.forEach((ear, k) => {
    const side = Math.sign(ear.x);
    const ring = 0.0105;
    const group = hang(ear, true, 0.13, 46);
    group.name = "feather-earring";
    const hoop = new Mesh(new TorusGeometry(ring, 0.0014, 8, 28), metal);
    hoop.position.y = -ring;
    hoop.rotation.y = Math.PI / 2;
    group.add(hoop);
    [
      { curl: 0.2, long: 0.15, turn: 0.1, wide: 0.034 },
      { curl: 0.3, long: 0.118, turn: 0.85, wide: 0.029 },
      { curl: 0.3, long: 0.1, turn: -0.75, wide: 0.027 },
    ].forEach(({ turn, ...cut }, n) => {
      const one = drawn({ ...cut, barbs: 44, seed: 5 + k * 40 + n * 9 });
      one.position.set(0, -ring * 2 + 0.001, (n - 1) * 0.0035);
      one.rotation.set(Math.PI + (n - 1) * 0.16, side * turn, 0, "XYZ");
      group.add(one);
      const cap = new Mesh(new TorusGeometry(0.0022, 0.0013, 6, 14), metal);
      cap.position.copy(one.position).y -= 0.006;
      cap.rotation.x = Math.PI / 2;
      cap.scale.z = 3;
      group.add(cap);
    });
  });
  // In the band of her crown, over her left temple: where her hairline is highest there.
  const e = scalp.unit;
  const [seat] = scalp.roots
    .filter(({ at, deep }) => deep < 0.9 && Math.abs(at.x - e * 1.35) < e * 0.5)
    .sort((a, b) => b.at.z - a.at.z);
  if (seat !== undefined) {
    const at = seat.at.clone().addScaledVector(seat.out, 0.01);
    const group = hang(at, false, 0.27, 150);
    group.name = "crown-plume";
    for (const cut of [
      { back: 0.02, curl: 0.4, long: 0.31, side: 0.42, wide: 0.07 },
      { back: -0.05, curl: 0.35, long: 0.19, side: 0.78, wide: 0.046 },
    ]) {
      const { back, side, ...shape } = cut;
      const one = drawn({ ...shape, barbs: 78, seed: 71 + side * 10 });
      one.rotation.set(-back, 0.15, -side);
      group.add(one);
    }
  }
  const [place, want, now, was] = [
    new Vector3(),
    new Vector3(),
    new Vector3(),
    new Vector3(),
  ];
  const [parent, turn] = [new Quaternion(), new Quaternion()];
  return {
    sway(dt) {
      head.updateWorldMatrix(true, false);
      head.getWorldQuaternion(parent);
      for (const { group, heavy, long, speed, stiff, tip } of trailing) {
        head.localToWorld(place.copy(group.position));
        // Hanging things fall straight, held a little off her neck; the plume stands as her head does.
        was.copy(heavy ? down : now.set(0, 1, 0)).applyQuaternion(parent);
        want
          .copy(heavy ? down : was)
          .add(
            now
              .set(
                heavy ? Math.sign(group.position.x) * 0.16 : 0,
                0,
                heavy ? 0.2 : 0,
              )
              .applyQuaternion(parent),
          )
          .normalize();
        // Set down somewhere else altogether, it starts there at rest.
        if (!(tip.distanceTo(place) < long * 6)) {
          tip.copy(place).addScaledVector(want, long);
          speed.set(0, 0, 0);
        }
        now.copy(place).addScaledVector(want, long).sub(tip);
        speed
          .addScaledVector(now, stiff * dt)
          .multiplyScalar(Math.exp(-(heavy ? 3.2 : 7) * dt));
        tip.addScaledVector(speed, dt);
        now.copy(tip).sub(place).normalize();
        tip.copy(place).addScaledVector(now, long);
        // Turned from the way it is hung to the way it lies now.
        turn.setFromUnitVectors(was.normalize(), now).multiply(parent);
        group.quaternion.copy(parent).invert().multiply(turn);
      }
    },
  };
}
