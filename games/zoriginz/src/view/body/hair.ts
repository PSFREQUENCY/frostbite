import {
  Group,
  InstancedMesh,
  type Material,
  Mesh,
  Object3D,
  SphereGeometry,
  Vector3,
} from "three";

import { beard } from "./beard.ts";
import { coilGeometry, curls } from "./coils.ts";
import type { Face } from "./face.ts";
import { locs } from "./locs.ts";
import type { Look } from "./look.ts";
import { scalp } from "./scalp.ts";
import { toon } from "./toon.ts";
import { wrap } from "./wrap.ts";

// Coily hair grows out, not down, and its outline is soft, so it is grown as Peaceful Savage grows its family's: thousands of tight
// curls packed densest at the outer shell of each volume over a dark core, so the silhouette reads as coils and no light shows through.
// Under every style a dark cap and a close layer of short coils cover the scalp to a real hairline. A puff, a bun or an afro sits on a
// joint of its own that bounces with each step; locs stand up like a crown; a wrap is cloth over it all. Near the camera every coil is
// drawn; further off a fifth of them, which keeps the outline.
export interface Hair {
  readonly group: Group;
  detail(high: boolean): void;
  dispose(): void;
  // `bob` is how fast the head is moving up or down, in metres a second; `sway` how fast it turns.
  update(dt: number, bob: number, sway: number): void;
}

interface Spring {
  readonly joint: Object3D;
  readonly rest: Vector3;
  offset: number;
  speed: number;
}

// How many coils each part of a head of hair has, near the camera.
const counts = { afro: 3600, beard: 280, bun: 1200, puff: 1500, top: 2200 };

export function createHair(
  look: Look,
  seed: number,
  joint: Object3D,
  face: Face,
): Hair {
  const shape = face.head;
  const L = shape.layout;
  const r = face.size;
  const place = (at: Vector3): Vector3 => face.place(at);
  const group = new Group();
  joint.add(group);
  const material = toon({ color: "#ffffff", rim: 0.32 });
  const core = toon({ color: look.hairColour, rim: 0.1 });
  const owned: Material[] = [material, core];
  const coils: InstancedMesh[] = [];
  const springs: Spring[] = [];
  const holder = (x: number, y: number, z: number): Object3D => {
    const made = new Object3D();
    made.position.copy(place(new Vector3(x, y, z)));
    group.add(made);
    springs.push({
      joint: made,
      offset: 0,
      rest: made.position.clone(),
      speed: 0,
    });
    return made;
  };
  // Where hair grows, for a point in the head's own units: not on the face below the hairline, not at or before the ears, and down the
  // back of the head to the nape.
  const growsAt = (at: Vector3): boolean => {
    const across = Math.abs(at.x);
    if (at.z > 0.15 && at.y < L.brow + 0.42 - across * 0.22) return false;
    if (across > 0.55 && at.y < L.eyes + 0.12 && at.z > -0.45) return false;
    return at.y > L.nose + 0.1 || (at.z < -0.2 && at.y > L.mouth);
  };
  // The same, for a point in the head joint's space.
  const keep = (at: Vector3): boolean =>
    growsAt(new Vector3(at.x / r, at.y / r - 0.88, (at.z - 0.005) / r));
  const anywhere = (): boolean => true;
  // The dark middle of a volume of curls; where hair may not grow its skin folds back inside.
  const fill = (
    parent: Object3D,
    radii: Vector3,
    allow: (at: Vector3) => boolean,
  ): void => {
    const geometry = new SphereGeometry(1, 24, 16);
    const position = geometry.getAttribute("position");
    const at = new Vector3();
    for (let index = 0; index < position.count; index += 1) {
      at.fromBufferAttribute(position, index)
        .multiply(radii)
        .multiplyScalar(0.82);
      if (!allow(at.clone().add(parent.position))) at.multiplyScalar(0.2);
      position.setXYZ(index, at.x, at.y, at.z);
    }
    geometry.computeVertexNormals();
    // The core, not the coils, casts the shadow: the same shape, at a thousandth of the cost.
    const shade = new Mesh(geometry, core);
    shade.castShadow = true;
    parent.add(shade);
  };
  const volume = (
    parent: Object3D,
    radii: Vector3,
    count: number,
    allow: (at: Vector3) => boolean,
    salt: number,
  ): void => {
    fill(parent, radii, allow);
    coils.push(
      curls(
        parent,
        { count, halo: 0.15, keep: allow, radii, size: r * 0.085 },
        material,
        look.hairColour,
        seed * 31 + salt,
        0,
      ),
    );
  };
  const style = look.hair;
  if (style === "wrap") wrap(group, face, look.wrap, owned);
  else if (style !== "bald") {
    const fade = style === "crop";
    coils.push(
      scalp(group, shape, {
        cap: core,
        colour: look.hairColour,
        count: fade ? 1900 : 1300,
        detail: 0,
        grows: growsAt,
        // A fade: full at the crown, a shadow by the ears and the nape.
        long: (at) =>
          fade ? Math.min(1, Math.max(0.05, (at.y - L.eyes) / 0.55)) : 0.7,
        material,
        place,
        size: r * (fade ? 0.055 : 0.06),
      }),
    );
    if (style === "crop") {
      const radii = new Vector3(r * 1.04, r, r * 1.16);
      const crown = (at: Vector3): boolean =>
        keep(at) && at.y / r - 0.88 > L.brow + 0.36;
      volume(holder(0, 0.62, -0.02), radii, counts.top, crown, 5);
    } else if (style === "puffs")
      for (const s of [1, -1])
        volume(
          holder(s * 0.84, 0.92, -0.12),
          new Vector3(r * 0.9, r * 0.84, r * 0.86),
          counts.puff,
          anywhere,
          s > 0 ? 11 : 13,
        );
    else if (style === "bun")
      volume(
        holder(0, 0.95, -0.62),
        new Vector3(r * 0.66, r * 0.6, r * 0.62),
        counts.bun,
        anywhere,
        17,
      );
    else if (style === "afro") {
      const round = (at: Vector3): boolean =>
        keep(at) || (Math.abs(at.x) > r * 1.02 && at.z < r * 0.55);
      volume(
        holder(0, 0.62, -0.5),
        new Vector3(r * 1.85, r * 1.6, r * 1.6),
        counts.afro,
        round,
        23,
      );
    } else {
      const crown = holder(0, 0, 0);
      const ropes = toon({ color: "#ffffff", rim: 0.3, vertexColors: true });
      owned.push(ropes);
      locs(
        crown,
        {
          centre: shape.skull.centre,
          grows: growsAt,
          place: (at) => place(at).sub(crown.position),
          radii: shape.skull.radii,
          size: r,
        },
        64,
        ropes,
        seed * 7 + 41,
      );
    }
  }
  if (look.beard)
    coils.push(
      beard(
        group,
        shape,
        place,
        {
          colour: look.hairColour,
          count: counts.beard,
          detail: 0,
          size: r * 0.06,
        },
        material,
      ),
    );
  for (const mesh of coils) mesh.castShadow = false;
  const full = coils.map((mesh) => mesh.count);
  const thin = (high: boolean): void =>
    coils.forEach((mesh, index) => {
      const most = full[index] ?? mesh.count;
      mesh.count = high ? most : Math.ceil(most / 5);
    });
  thin(false);
  return {
    detail: thin,
    dispose() {
      group.removeFromParent();
      const shared = coilGeometry(0);
      group.traverse((part) => {
        if (part instanceof InstancedMesh) part.dispose();
        if (part instanceof Mesh && part.geometry !== shared)
          part.geometry.dispose();
      });
      for (const thing of owned) thing.dispose();
    },
    group,
    update(dt, bob, sway) {
      // A damped spring a little looser than a step, so a puff lags each bob of the head and bounces back; turning swings it aside.
      for (const spring of springs) {
        const pull = -spring.offset * 200 - spring.speed * 12 - bob * 30;
        spring.speed += pull * dt;
        spring.offset = Math.max(
          -0.08,
          Math.min(0.08, spring.offset + spring.speed * dt),
        );
        spring.joint.position
          .copy(spring.rest)
          .add(new Vector3(sway * r * 0.3, spring.offset * r, 0));
      }
    },
  };
}
