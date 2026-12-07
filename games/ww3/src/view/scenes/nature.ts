import {
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";

import { frontAngle, fronts, ring, toRing } from "../../world/street.ts";
import { clay, glow, ownClay } from "../clay.ts";

// Nature for the hometown: trees of soft clay (a trunk and three lumps of leaves, each tree its own size and green), drawn many at a
// time, swaying a little in the night breeze, all round the ring; and the park among the fronts.

export interface Trees {
  readonly group: Group;
  update(time: number): void;
}

const greens = ["#2f6a3a", "#3f8a4a", "#2a5a40", "#4a9a5a", "#356f2f"] as const;

// Trees at (x, z, size), from `seed` for their greens.
export function createTrees(
  spots: readonly (readonly [number, number, number])[],
  seed: number,
): Trees {
  const group = new Group();
  const count = Math.max(1, spots.length);
  const trunks = new InstancedMesh(
    new CylinderGeometry(0.14, 0.22, 2.2, 8),
    clay("#5a3a24", { prints: 0.1 }),
    count,
  );
  const leaves = new InstancedMesh(
    new IcosahedronGeometry(1, 1),
    ownClay("#ffffff", { prints: 0.12 }),
    count * 3,
  );
  trunks.castShadow = true;
  leaves.castShadow = true;
  trunks.count = spots.length;
  leaves.count = spots.length * 3;
  spots.forEach((_, at) => {
    for (let lump = 0; lump < 3; lump += 1)
      leaves.setColorAt(
        at * 3 + lump,
        ownClay(greens[(at * 3 + lump + seed) % greens.length] ?? "#2f6a3a")
          .color,
      );
  });
  group.add(trunks, leaves);
  const place = new Matrix4();
  const scale = new Matrix4();
  const lumps = [
    [0, 2.7, 0, 1.15],
    [-0.55, 2.25, 0.2, 0.8],
    [0.5, 2.35, -0.25, 0.85],
  ] as const;
  const update = (time: number): void => {
    spots.forEach(([x, z, size], at) => {
      const sway = Math.sin(time * 0.8 + at * 1.7) * 0.03;
      place.makeRotationZ(sway);
      place.setPosition(x, 1.1 * size, z);
      scale.makeScale(size, size, size);
      trunks.setMatrixAt(at, place.clone().multiply(scale));
      lumps.forEach(([lx, ly, lz, ls], lump) => {
        place.makeRotationY(at + lump);
        place.setPosition(
          x + (lx + sway * ly * 3) * size,
          ly * size,
          z + lz * size,
        );
        scale.makeScale(ls * size, ls * size * 0.85, ls * size);
        leaves.setMatrixAt(at * 3 + lump, place.clone().multiply(scale));
      });
    });
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { group, update };
}

// The park in the ring's fronts at `angle`, `span` radians wide: a lawn running back from the pavement with its own trees, a pond and
// benches, a hedge of soft clay to either side, flower beds along its edge, and on the pavement at its gate the ring of standing stones
// round a mat, lit by two lanterns, where the player meditates.
export function createPark(
  angle: number,
  span: number,
): { readonly group: Group; update(time: number): void } {
  const park = new Group();
  const at = (radius: number, turn = 0): readonly [number, number] =>
    toRing(angle + turn, radius);
  const lawn = new Mesh(
    new RingGeometry(
      ring.facade - 0.4,
      ring.facade + 10,
      24,
      1,
      -(angle + span / 2),
      span,
    ),
    clay("#2f5a30", { prints: 0.12 }),
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = 0.03;
  lawn.receiveShadow = true;
  park.add(lawn);
  for (const side of [-1, 1]) {
    const [hx, hz] = at(ring.facade + 4, (side * span) / 2);
    const hedge = new Mesh(
      new CapsuleGeometry(0.45, 7, 6, 12),
      ownClay("#2a5a2a", { prints: 0.15 }),
    );
    hedge.rotation.x = Math.PI / 2;
    hedge.position.set(hx, 0.45, hz);
    hedge.rotation.z = -(angle + (side * span) / 2);
    park.add(hedge);
  }
  const [sx, sz] = at(ring.doors);
  const stones = new Mesh(
    new TorusGeometry(1.1, 0.05, 6, 40),
    glow("#7ff0e0", 1.2),
  );
  stones.rotation.x = -Math.PI / 2;
  stones.position.set(sx, 0.17, sz);
  park.add(stones);
  for (let stone = 0; stone < 7; stone += 1) {
    const turn = (stone / 7) * Math.PI * 2;
    const rock = new Mesh(
      new CapsuleGeometry(0.14, 0.3 + (stone % 3) * 0.15, 4, 8),
      clay("#8a8478", { prints: 0.2 }),
    );
    rock.position.set(
      sx + Math.cos(turn) * 1.35,
      0.35,
      sz + Math.sin(turn) * 1.35,
    );
    park.add(rock);
  }
  const mat = new Mesh(
    new CylinderGeometry(0.55, 0.55, 0.04, 20),
    ownClay("#7a4a8a", { prints: 0.05 }),
  );
  mat.position.set(sx, 0.16, sz);
  park.add(mat);
  const [px, pz] = at(ring.facade + 5, span / 5);
  const pond = new Mesh(
    new CylinderGeometry(1.8, 1.8, 0.05, 28),
    glow("#2a6a9a", 0.5),
  );
  pond.position.set(px, 0.05, pz);
  park.add(pond);
  for (const turn of [-span / 4, span / 3]) {
    const [bx, bz] = at(ring.facade + 2.4, turn);
    const bench = new Mesh(
      new CapsuleGeometry(0.2, 1.3, 4, 10),
      clay("#6a4a30", { prints: 0.1 }),
    );
    bench.rotation.z = Math.PI / 2;
    bench.rotation.y = -(angle + turn);
    bench.position.set(bx, 0.45, bz);
    park.add(bench);
  }
  for (let bed = 0; bed < 12; bed += 1) {
    const [fx, fz] = at(
      ring.facade + 0.4,
      -span / 2 + 0.06 + (bed / 11) * (span - 0.12),
    );
    const flower = new Mesh(
      new SphereGeometry(0.13, 8, 6),
      glow(
        ["#ff7ab0", "#f2c74a", "#c9b6ff", "#ff9a3a"][bed % 4] ?? "#ff7ab0",
        0.6,
      ),
    );
    flower.position.set(fx, 0.25, fz);
    park.add(flower);
  }
  for (const side of [-1, 1]) {
    const [lx, lz] = at(ring.doors + 0.6, side * 0.1);
    const post = new Mesh(
      new CylinderGeometry(0.05, 0.05, 1.8, 6),
      clay("#3a3440", { prints: 0.05 }),
    );
    post.position.set(lx, 0.9, lz);
    const lantern = new Mesh(
      new SphereGeometry(0.16, 10, 8),
      glow("#ffd27a", 2.2),
    );
    lantern.position.set(lx, 1.85, lz);
    park.add(post, lantern);
  }
  const trees = createTrees(
    [
      [...at(ring.facade + 3.5, -span / 3), 1.5],
      [...at(ring.facade + 7, span / 4), 1.3],
      [...at(ring.facade + 8.5, -span / 8), 1.8],
      [...at(ring.facade + 3, span / 2.6), 1.1],
    ],
    4,
  );
  park.add(trees.group);
  return { group: park, update: trees.update };
}

// Trees round the ring: in the gaps between the fronts, along the inner pavement, round the spire in the plaza, and a ridge of tall
// ones behind the roofs.
export const ringTrees = (): readonly (readonly [number, number, number])[] => {
  const gap = (Math.PI * 2) / fronts.length;
  return [
    ...fronts.map(
      (_, at) =>
        [...toRing(frontAngle(at) + gap / 2, ring.facade - 0.3), 0.9] as const,
    ),
    ...Array.from(
      { length: 12 },
      (_, at) =>
        [...toRing(at * (Math.PI / 6) + 0.26, ring.plaza + 1.3), 0.7] as const,
    ),
    ...Array.from(
      { length: 6 },
      (_, at) => [...toRing(at * (Math.PI / 3), 7.2), 0.8] as const,
    ),
    ...Array.from(
      { length: 30 },
      (_, at) =>
        [
          ...toRing(at * (Math.PI / 15), 34 + (at % 3) * 3),
          2.2 + (at % 4) * 0.4,
        ] as const,
    ),
  ];
};
