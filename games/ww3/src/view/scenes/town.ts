import {
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
} from "three";

import {
  doorAt,
  frontAngle,
  frontOf,
  fronts,
  frontSpan,
  ring,
  toRing,
} from "../../world/street.ts";
import { clay, glow, metal, ownClay } from "../clay.ts";
import { createFolk, type Path } from "../folk.ts";
import type { Tape } from "../vhs.ts";
import {
  archShape,
  createSpire,
  curvedWall,
  faceIn,
  neonSign,
  tower,
} from "./architecture.ts";
import { createPark, createTrees, ringTrees } from "./nature.ts";
import { createTraffic } from "./traffic.ts";

// The wrestler's hometown at night, alive and walkable all the way round: a ring boulevard of soft, curved, futuristic fronts under
// flickering neon (home, the GM Café, the Mempool Arcade, the Drip Shop, the Tape Rental with nine TVs all playing TAPE-369, Block
// Realty, Hodl Park, the four gyms and the Genesis Shuttle), each with an arched door, round windows, and towers like stones stood
// on end behind it; a gold beacon spins over the doors that move the week on. In the middle, the plaza and its spire wound with light.
// Trees everywhere, lamps round the pavement, townsfolk walking it, and traffic of every kind going round overhead. Each hometown
// paints its fronts its own colours.

export interface Town {
  readonly group: Group;
  // Which hometown's colours (the rules' home number).
  set(home: number): void;
  // Which fronts (by number in `fronts`) carry a beacon.
  light(lit: readonly number[]): void;
  update(time: number): void;
}

// The walkers: short stretches of the outer and inner pavements, there and back, some stopping a while.
const walkers: readonly Path[] = Array.from({ length: 40 }, (_, index) => {
  const outer = index % 3 !== 0;
  const radius = outer ? ring.doors - 1 - (index % 2) * 0.7 : ring.plaza + 1.1;
  const angle = index * 0.61;
  return {
    from: toRing(angle, radius),
    pause: index % 4 === 0 ? 5 : 1.2,
    speed: 0.7 + (index % 5) * 0.18,
    to: toRing(angle + (outer ? 0.28 : 0.45), radius),
  };
});
const tints = [
  "#3a1f5a",
  "#5a2a1f",
  "#1f3a5a",
  "#2a4a2a",
  "#4a1f3a",
  "#1f4a4a",
  "#5a4a1f",
] as const;
const rings = ["#7ff0e0", "#ff7ab0", "#f2c74a", "#c9b6ff"] as const;
const doorGlow = {
  gym: "#ff5a4a",
  home: "#ffd27a",
  park: "#7ff0e0",
  shuttle: "#7ff0e0",
  store: "#ffb0d8",
} as const;

// A part flat on the ground, facing up.
const flat = <T extends Mesh>(part: T, y: number): T => {
  part.rotation.x = -Math.PI / 2;
  part.position.y = y;
  part.receiveShadow = true;
  return part;
};

export function createTown(tapes: readonly Tape[]): Town {
  const group = new Group();
  const ground = (
    inner: number,
    outer: number,
    colour: string,
    y: number,
  ): Mesh =>
    flat(
      new Mesh(
        new RingGeometry(inner, outer, 120),
        clay(colour, { prints: 0.05 }),
      ),
      y,
    );
  group.add(
    flat(
      new Mesh(new CircleGeometry(60, 64), clay("#26222c", { prints: 0.05 })),
      0,
    ),
    ground(ring.doors - 2.4, ring.facade + 0.2, "#4a4650", 0.02),
    ground(ring.plaza, ring.plaza + 2.4, "#4a4650", 0.02),
    flat(
      new Mesh(
        new CircleGeometry(ring.plaza, 64),
        clay("#5a5468", { prints: 0.08 }),
      ),
      0.02,
    ),
    flat(
      new Mesh(
        new RingGeometry(ring.lane - 0.06, ring.lane + 0.06, 120),
        glow("#7ff0e0", 0.8),
      ),
      0.03,
    ),
  );
  const folk = createFolk(walkers, 5);
  const trees = createTrees(ringTrees(), 2);
  const spire = createSpire();
  const traffic = createTraffic();
  group.add(folk.mesh, trees.group, spire.group, traffic.group);
  const neons: Mesh[] = [];
  const beacons: Mesh[] = [];
  const growing: { update(time: number): void }[] = [trees, spire, traffic];
  const paints = fronts.map((_, at) =>
    ownClay(tints[at % tints.length] ?? "#3a1f5a", { prints: 0.06 }),
  );
  const place = (
    part: Mesh,
    angle: number,
    radius: number,
    y: number,
  ): void => {
    const [x, z] = toRing(angle, radius);
    part.position.set(x, y, z);
    faceIn(part, angle);
    group.add(part);
  };
  fronts.forEach((front, at) => {
    const angle = frontAngle(at);
    const paint = paints[at] ?? ownClay("#3a1f5a");
    const beacon = new Mesh(new OctahedronGeometry(0.32), glow("#f2c74a", 3));
    const [bx, bz] = doorAt(at);
    beacon.position.set(bx, 3.4, bz);
    beacon.visible = false;
    group.add(beacon);
    beacons.push(beacon);
    const sign = neonSign(
      front.sign,
      at % 2 === 0 ? "#ff7ab0" : "#7ff0e0",
      4.2,
    );
    neons.push(sign);
    if (front.kind === "park") {
      const park = createPark(angle, frontSpan);
      group.add(park.group);
      growing.push(park);
      place(sign, angle, ring.facade + 0.5, 3);
      return;
    }
    const tall = 6.5 + (at % 3) * 1.5;
    group.add(curvedWall(angle, frontSpan, ring.facade, tall, paint));
    place(sign, angle, ring.facade - 0.08, 3.75);
    const wide = front.kind === "shuttle";
    place(
      new Mesh(archShape(wide ? 3 : 2, 2.9), glow(doorGlow[front.kind], 1.4)),
      angle,
      ring.facade - 0.05,
      0,
    );
    place(
      new Mesh(
        archShape(wide ? 2.6 : 1.6, 2.6),
        clay("#120a1c", { prints: 0 }),
      ),
      angle,
      ring.facade - 0.07,
      0.02,
    );
    for (const side of [-1, 1]) {
      if (front.kind === "store" && front.which === 3 && side < 0) continue;
      const window = new Mesh(
        new CircleGeometry(0.9, 24),
        glow(at % 2 === 0 ? "#ffd27a" : "#9fd8ff", 0.7),
      );
      place(window, angle + side * 0.11, ring.facade - 0.08, 2.4);
    }
    const [tx, tz] = toRing(
      angle + ((at % 2) - 0.5) * 0.12,
      ring.facade + 4 + (at % 3),
    );
    group.add(
      tower(
        tx,
        tz,
        tall + 6 + (at % 4) * 4,
        paint,
        rings[at % rings.length] ?? "#7ff0e0",
      ),
    );
  });
  // The Tape Rental's window: a wall of nine TVs left of its door.
  const rental = frontAngle(frontOf("store", 3)) - 0.12;
  for (let row = 0; row < 3; row += 1)
    for (let col = 0; col < 3; col += 1) {
      const turn = rental + (col - 1) * 0.045;
      const set = new Mesh(new SphereGeometry(0.5, 12, 8), metal("#18181c"));
      set.scale.set(1, 0.8, 0.4);
      place(set, turn, ring.facade - 0.3, 0.8 + row * 0.85);
      const screen = new Mesh(
        new PlaneGeometry(0.72, 0.56),
        new MeshBasicMaterial({
          color: "#ffffff",
          fog: false,
          map: tapes[(row + col) % tapes.length]?.texture ?? null,
        }),
      );
      place(screen, turn, ring.facade - 0.52, 0.8 + row * 0.85);
    }
  // Lamps flanking every door, against the fronts, clear of the walk.
  fronts.forEach((_, at) => {
    for (const side of [-1, 1]) {
      const [x, z] = toRing(frontAngle(at) + side * 0.2, ring.facade - 0.6);
      const pole = new Mesh(
        new CylinderGeometry(0.06, 0.08, 4.2, 8),
        metal("#3a3f4a"),
      );
      pole.position.set(x, 2.1, z);
      const light = new Mesh(
        new SphereGeometry(0.28, 12, 10),
        glow("#ffe2a8", 2.4),
      );
      light.position.set(x, 4.3, z);
      group.add(pole, light);
    }
  });
  return {
    group,
    light(lit) {
      beacons.forEach((beacon, at) => {
        beacon.visible = lit.includes(at);
      });
    },
    update(time) {
      folk.update(time);
      for (const part of growing) part.update(time);
      beacons.forEach((beacon, at) => {
        beacon.position.y = 3.4 + Math.sin(time * 3 + at) * 0.18;
        beacon.rotation.y = time * 2;
      });
      // A sign now and then stutters, the way old neon does.
      neons.forEach((sign, at) => {
        sign.visible =
          Math.sin(time * 13 + at * 7) > -0.97 ||
          Math.floor(time * 3 + at) % 5 !== 0;
      });
    },
    set(home) {
      paints.forEach((paint, at) =>
        paint.color.set(tints[(home + at) % tints.length] ?? "#3a1f5a"),
      );
    },
  };
}
