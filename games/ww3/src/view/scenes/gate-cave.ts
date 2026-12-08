import {
  BackSide,
  CatmullRomCurve3,
  ConeGeometry,
  Group,
  InstancedMesh,
  Mesh,
  Object3D,
  OctahedronGeometry,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";

import { clay, glow } from "../clay.ts";

// The cyber cave the Fate Gate stands in: a great dome of dark rock, its walls run through with glowing circuit veins in cyan and
// magenta, stalactites hanging from the roof, crystals lit from inside along the walls, and two lines of light on the floor leading
// up to the gate.

const radius = 90;
// A steady scatter (the same every time): 0 to 1.
const scatter = (n: number): number => {
  const v = Math.sin(n * 12.9898) * 43_758.5453;
  return v - Math.floor(v);
};
// A point on the dome's inside at `turn` round it (radians) and `rise` up it (0 at the floor, 1 at the top).
const onDome = (turn: number, rise: number, inset = 0): Vector3 => {
  const up = rise * (Math.PI / 2);
  const r = radius - inset;
  return new Vector3(
    Math.cos(turn) * Math.cos(up) * r,
    Math.sin(up) * r * 0.55,
    Math.sin(turn) * Math.cos(up) * r - 10,
  );
};

export function createCave(): Group {
  const group = new Group();
  const shell = new SphereGeometry(
    radius,
    48,
    20,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  // Rough the rock: every point pushed in or out a little, the same way every time.
  const points = shell.getAttribute("position");
  for (let n = 0; n < points.count; n += 1) {
    const bump = 1 + (scatter(n * 0.37) - 0.5) * 0.08;
    points.setXYZ(
      n,
      points.getX(n) * bump,
      points.getY(n) * bump * 0.55,
      points.getZ(n) * bump,
    );
  }
  shell.computeVertexNormals();
  const dome = new Mesh(
    shell,
    clay("#2a2236", { prints: 0.15, side: BackSide }),
  );
  dome.position.z = -10;
  const floor = new Mesh(
    new PlaneGeometry(radius * 2.2, radius * 2.2),
    clay("#120d1a", { prints: 0, rim: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  group.add(dome, floor);
  // A ring of light on the floor before the doors, where the lines end.
  const ring = new Mesh(new RingGeometry(7, 7.3, 64), glow("#3fe0ff", 1.4));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.03, -4);
  group.add(ring);
  for (const side of [-1, 1]) {
    const line = new Mesh(new PlaneGeometry(0.25, 60), glow("#3fe0ff", 1.6));
    line.rotation.x = -Math.PI / 2;
    line.position.set(side * 5, 0.02, 16);
    group.add(line);
  }
  // The veins: each a glowing line wandering up the wall from the floor.
  for (let vein = 0; vein < 16; vein += 1) {
    const start = scatter(vein + 3) * Math.PI * 2;
    const path = new CatmullRomCurve3(
      Array.from({ length: 7 }, (_, step) =>
        onDome(
          start + (scatter(vein * 7 + step) - 0.5) * 0.25 * step,
          step / 8,
          0.6,
        ),
      ),
    );
    const colour = vein % 3 === 0 ? "#ff4fd8" : "#3fe0ff";
    group.add(new Mesh(new TubeGeometry(path, 48, 0.18, 5), glow(colour, 1.5)));
  }
  const place = new Object3D();
  const spikes = new InstancedMesh(
    new ConeGeometry(1, 7, 6),
    clay("#352b44", { prints: 0.2 }),
    70,
  );
  for (let n = 0; n < 70; n += 1) {
    const spot = onDome(
      scatter(n * 5 + 1) * Math.PI * 2,
      0.45 + scatter(n * 3) * 0.5,
      2,
    );
    place.position.copy(spot);
    place.rotation.set(Math.PI, 0, 0);
    place.scale.setScalar(0.6 + scatter(n * 11) * 1.4);
    place.updateMatrix();
    spikes.setMatrixAt(n, place.matrix);
  }
  const crystals = new InstancedMesh(
    new OctahedronGeometry(1, 0),
    glow("#7ff0e0", 1.2),
    36,
  );
  for (let n = 0; n < 36; n += 1) {
    const spot = onDome(
      scatter(n * 9 + 4) * Math.PI * 2,
      0.02,
      6 + scatter(n) * 6,
    );
    place.position.set(spot.x, 0.8, spot.z);
    place.rotation.set(scatter(n + 2), n, scatter(n + 5) * 0.6);
    place.scale.set(0.8, 1.4 + scatter(n * 2) * 2, 0.8);
    place.updateMatrix();
    crystals.setMatrixAt(n, place.matrix);
  }
  group.add(spikes, crystals);
  return group;
}
