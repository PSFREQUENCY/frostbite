import {
  Bone,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type InstancedMesh,
} from "three";

import { hash } from "../../rules/noise.ts";
import {
  cloud,
  coil,
  coils,
  hairMaterial,
  locs,
  painted,
  random,
  type Volume,
} from "./hair-parts.ts";
import type { Look } from "./look.ts";

// Coily hair that grows out, not down. Close up it is thousands of tight coils, one instanced mesh a volume, densest at the outer shell
// so the outline reads as coils and darker deeper in; far off it is a clumped cloud with the same outline. Puffs and buns sit on springs
// and bounce with each step; locs hang from the scalp and sway.
export interface Hair {
  readonly group: Group;
  detail(high: boolean): void;
  dispose(): void;
  // `bob` is how fast the head is moving up or down, in metres a second.
  update(dt: number, bob: number, sway: number): void;
}

export function createHair(
  look: Look,
  seed: number,
  id: number,
  head: Bone,
  jaw: Bone,
  scale: number,
): Hair {
  const next = random(hash(seed, id, 41, 7));
  const h = scale;
  const v = (x: number, y: number, z: number): Vector3 =>
    new Vector3(x, y, z).multiplyScalar(h);
  const group = new Group();
  head.add(group);
  const high: (InstancedMesh | Mesh)[] = [];
  const low: Mesh[] = [];
  const springs: {
    readonly mesh: Group;
    readonly rest: number;
    offset: number;
    speed: number;
  }[] = [];
  const scalp: Volume = {
    centre: v(0, 0.105, -0.002),
    radii: v(0.08, 0.1, 0.105),
  };
  const growsHere = (p: Vector3): boolean =>
    p.y < 0.06 * h ||
    (p.z > 0.03 * h && p.y < 0.15 * h) ||
    (Math.abs(p.x) > 0.06 * h && p.y < 0.1 * h);
  const crop = (count: number): void => {
    high.push(coils(scalp, count, look.hairColour, next, true, growsHere));
    const cap = new Mesh(
      painted(
        new SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
        new Color(look.hairColour).multiplyScalar(0.8),
      ),
      hairMaterial,
    );
    cap.scale.copy(scalp.radii).multiplyScalar(0.985);
    cap.position.copy(scalp.centre);
    cap.rotation.x = -0.35;
    low.push(cap);
  };
  const puff = (volume: Volume, count: number, band: boolean): void => {
    const holder = new Group();
    holder.position.copy(volume.centre);
    const local: Volume = { centre: new Vector3(), radii: volume.radii };
    const many = coils(local, count, look.hairColour, next, false, () => false);
    const far = cloud(local, look.hairColour, next);
    holder.add(many, far);
    high.push(many);
    low.push(far);
    if (band) {
      const tie = new Mesh(
        new TorusGeometry(volume.radii.x * 0.62, 0.006 * h, 6, 18),
        new MeshStandardMaterial({ color: look.wrap, roughness: 0.6 }),
      );
      tie.position.set(0, -volume.radii.y * 0.7, 0);
      tie.rotation.x = Math.PI / 2;
      holder.add(tie);
    }
    group.add(holder);
    springs.push({
      mesh: holder,
      offset: 0,
      rest: holder.position.y,
      speed: 0,
    });
  };
  if (look.hair === "wrap") {
    const wrap = new Mesh(
      new SphereGeometry(1, 20, 14),
      new MeshStandardMaterial({ color: look.wrap, roughness: 0.85 }),
    );
    wrap.scale.copy(v(0.09, 0.085, 0.108));
    wrap.position.copy(v(0, 0.135, -0.012));
    const knot = new Mesh(new SphereGeometry(0.03 * h, 12, 10), wrap.material);
    knot.position.copy(v(0, 0.205, 0.035));
    group.add(wrap, knot);
  } else if (look.hair === "afro") {
    const volume: Volume = {
      centre: v(0, 0.13, -0.02),
      radii: v(0.125, 0.115, 0.125),
    };
    high.push(
      coils(
        volume,
        1800,
        look.hairColour,
        next,
        false,
        (p) => p.y < 0.03 * h || (p.z > 0.03 * h && p.y < 0.12 * h),
      ),
    );
    low.push(cloud(volume, look.hairColour, next));
  } else if (look.hair === "puffs") {
    crop(700);
    for (const side of [1, -1])
      puff(
        {
          centre: v(0.072 * side, 0.168, -0.022),
          radii: v(0.056, 0.054, 0.056),
        },
        650,
        true,
      );
  } else if (look.hair === "bun") {
    crop(700);
    puff({ centre: v(0, 0.19, -0.05), radii: v(0.05, 0.046, 0.05) }, 600, true);
  } else if (look.hair === "crop") crop(1100);
  else if (look.hair === "locs") {
    crop(600);
    const hanging = new Group();
    hanging.add(locs(look, h, next));
    group.add(hanging);
    springs.push({ mesh: hanging, offset: 0, rest: 0, speed: 0 });
  }
  if (look.beard) {
    const beard: Volume = {
      centre: v(0, 0.022, 0.052),
      radii: v(0.064, 0.05, 0.055),
    };
    const mesh = coils(
      beard,
      450,
      look.hairColour,
      next,
      true,
      (p) =>
        p.y > 0.045 * h ||
        p.z < 0 ||
        (Math.abs(p.x) < 0.024 * h && p.y > 0.018 * h && p.y < 0.044 * h),
    );
    jaw.add(mesh);
    high.push(mesh);
  }
  for (const mesh of [...high, ...low])
    if (mesh.parent === null) group.add(mesh);
  const show = (on: boolean): void => {
    for (const mesh of high) mesh.visible = on;
    for (const mesh of low) mesh.visible = !on;
  };
  show(false);
  return {
    detail: show,
    dispose() {
      group.removeFromParent();
      for (const mesh of [...high, ...low]) {
        mesh.removeFromParent();
        if (mesh.geometry !== coil) mesh.geometry.dispose();
      }
    },
    group,
    update(dt, bob, sway) {
      for (const spring of springs) {
        // A damped spring: the puff lags the head's bob and swings back.
        spring.speed +=
          (-spring.offset * 260 - spring.speed * 14 - bob * 18) * dt;
        spring.offset = Math.max(
          -0.02,
          Math.min(0.02, spring.offset + spring.speed * dt),
        );
        if (spring.rest === 0)
          spring.mesh.rotation.set(spring.offset * 6, 0, sway * 0.15);
        else spring.mesh.position.y = spring.rest + spring.offset * h;
      }
    },
  };
}
