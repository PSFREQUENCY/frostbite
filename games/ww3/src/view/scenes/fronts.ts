import {
  CapsuleGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  type Material,
  type Object3D,
} from "three";

import {
  aroundCourt,
  court,
  courts,
  frontAngle,
  fronts,
  frontSpan,
} from "../../world/town-map.ts";
import { clay, glow, metal } from "../clay.ts";
import { pick } from "../../world/pick.ts";
import type { Tape } from "../vhs.ts";
import { archShape, curvedWall, faceIn, tower } from "./architecture.ts";

// The town's stores and gyms round their courts: a sweep of curved wall with an arched door and round windows, a tower like a river
// stone stood on end behind it, and lamps either side of the door; the Tape Rental with its wall of nine TVs all playing TAPE-369; and
// the Genesis Shuttle on its launch pad at the Waterfront.

const rings = ["#7ff0e0", "#ff7ab0", "#f2c74a", "#c9b6ff"] as const;
const doorGlow = { gym: "#ff5a4a", shuttle: "#7ff0e0", store: "#ffb0d8" };

// A group at a court's middle, for parts placed round it by angle and radius, each turned to face the middle.
export function courtGroup(at: number): {
  group: Group;
  place(part: Object3D, angle: number, radius: number, y: number): void;
} {
  const group = new Group();
  const where = pick(courts, at);
  group.position.set(where.x, 0, where.z);
  return {
    group,
    place(part, angle, radius, y) {
      part.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      faceIn(part, angle);
      group.add(part);
    },
  };
}

// Two lamps either side of a door, against the front.
export function doorLamps(at: number): Group {
  const made = new Group();
  for (const side of [-1, 1]) {
    const [x, z] = aroundCourt(
      pick(fronts, at).court,
      frontAngle(at) + side * 0.24,
      court.face - 0.7,
    );
    const pole = new Mesh(
      new CylinderGeometry(0.06, 0.08, 3.6, 8),
      metal("#3a3f4a"),
    );
    pole.position.set(x, 1.8, z);
    const light = new Mesh(
      new SphereGeometry(0.26, 12, 10),
      glow("#ffe2a8", 2.4),
    );
    light.position.set(x, 3.7, z);
    made.add(pole, light);
  }
  return made;
}

// A store's or gym's front.
export function storeFront(
  at: number,
  paint: Material,
  tapes: readonly Tape[],
): Group {
  const front = pick(fronts, at);
  const kind = front.kind === "gym" ? "gym" : "store";
  const { group, place } = courtGroup(front.court);
  const angle = frontAngle(at);
  const tall = 6 + (at % 3) * 1.3;
  group.add(curvedWall(angle, frontSpan, court.face, tall, paint));
  place(
    new Mesh(archShape(2, 2.9), glow(doorGlow[kind], 1.4)),
    angle,
    court.face - 0.05,
    0,
  );
  place(
    new Mesh(archShape(1.6, 2.6), clay("#120a1c", { prints: 0 })),
    angle,
    court.face - 0.07,
    0.02,
  );
  for (const side of [-1, 1]) {
    if (front.kind === "store" && front.which === 3 && side < 0) continue;
    place(
      new Mesh(
        new CircleGeometry(0.8, 24),
        glow(at % 2 === 0 ? "#ffd27a" : "#9fd8ff", 0.7),
      ),
      angle + side * 0.17,
      court.face - 0.08,
      2.3,
    );
  }
  const behind = court.face + 4 + (at % 3);
  group.add(
    tower(
      Math.cos(angle + ((at % 2) - 0.5) * 0.2) * behind,
      Math.sin(angle + ((at % 2) - 0.5) * 0.2) * behind,
      tall + 5 + (at % 4) * 3,
      paint,
      pick(rings, at % rings.length),
    ),
  );
  // The Tape Rental's window: a wall of nine TVs left of its door.
  if (front.kind === "store" && front.which === 3)
    for (let row = 0; row < 3; row += 1)
      for (let col = 0; col < 3; col += 1) {
        const turn = angle - 0.17 + (col - 1) * 0.07;
        const set = new Mesh(new SphereGeometry(0.5, 12, 8), metal("#18181c"));
        set.scale.set(1, 0.8, 0.4);
        place(set, turn, court.face - 0.3, 0.8 + row * 0.85);
        place(
          new Mesh(
            new PlaneGeometry(0.72, 0.56),
            new MeshBasicMaterial({
              color: "#ffffff",
              fog: false,
              map: tapes[(row + col) % tapes.length]?.texture ?? null,
            }),
          ),
          turn,
          court.face - 0.52,
          0.8 + row * 0.85,
        );
      }
  return group;
}

// The Genesis Shuttle on its pad: a glowing ring on the ground, a gantry, and the rocket, with a ramp up to its hatch.
export function shuttlePad(at: number): {
  group: Group;
  update(time: number): void;
} {
  const front = pick(fronts, at);
  const { group, place } = courtGroup(front.court);
  const angle = frontAngle(at);
  const spot = new Group();
  const pad = new Mesh(new CylinderGeometry(4, 4.4, 0.3, 40), metal("#3a3f4a"));
  pad.position.y = 0.15;
  const halo = new Mesh(
    new TorusGeometry(4.2, 0.08, 6, 48),
    glow("#7ff0e0", 1.6),
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.32;
  const body = new Mesh(
    new CapsuleGeometry(1.2, 6, 8, 20),
    clay("#e8e4f0", { prints: 0.05 }),
  );
  body.position.y = 4.6;
  const nose = new Mesh(new ConeGeometry(1.2, 2.4, 20), glow("#ff7ab0", 0.6));
  nose.position.y = 9.4;
  spot.add(pad, halo, body, nose);
  for (let fin = 0; fin < 3; fin += 1) {
    const turn = (fin / 3) * Math.PI * 2;
    const wing = new Mesh(
      new CapsuleGeometry(0.18, 1.6, 4, 8),
      glow("#ff7ab0", 0.5),
    );
    wing.position.set(Math.cos(turn) * 1.3, 1.6, Math.sin(turn) * 1.3);
    wing.rotation.z = Math.cos(turn) * 0.4;
    wing.rotation.x = -Math.sin(turn) * 0.4;
    spot.add(wing);
  }
  const gantry = new Mesh(
    new CylinderGeometry(0.25, 0.25, 11, 8),
    metal("#5a5f6a"),
  );
  gantry.position.set(-3.2, 5.5, -1);
  const ramp = new Mesh(archShape(1.4, 2.2), glow("#7ff0e0", 1.2));
  ramp.position.set(0, 1.2, 1.25);
  spot.add(gantry, ramp);
  place(spot, angle, court.face + 1.5, 0);
  return {
    group,
    update(time) {
      halo.scale.setScalar(1 + Math.sin(time * 2) * 0.03);
    },
  };
}

// The trailhead up the WAGMI mountain and the stairs down to the Underground: an arch of light between two stone pillars (the stairs
// with the dark of the way down and its steps glowing).
export function gateFront(at: number, colour: string, down: boolean): Group {
  const { group, place } = courtGroup(pick(fronts, at).court);
  const angle = frontAngle(at);
  place(
    new Mesh(archShape(3.2, 4.2), glow(colour, 1.6)),
    angle,
    court.face - 0.4,
    0,
  );
  for (const side of [-1, 1]) {
    const pillar = new Mesh(
      new CapsuleGeometry(0.5, 4, 6, 12),
      clay("#6a6058", { prints: 0.2 }),
    );
    place(pillar, angle + side * 0.15, court.face - 0.4, 2.4);
  }
  if (down)
    for (let step = 0; step < 5; step += 1) {
      const edge = new Mesh(
        new PlaneGeometry(2.6, 0.08),
        glow(colour, 1.2 - step * 0.2),
      );
      // Flat on the ground first, then turned to face the court.
      edge.rotation.order = "YXZ";
      edge.rotation.x = -Math.PI / 2;
      place(edge, angle, court.face - 1.2 + step * 0.5, 0.04);
    }
  return group;
}
