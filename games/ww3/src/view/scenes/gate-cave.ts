import {
  BackSide,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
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

// The cyber cave the Fate Gate stands in, deep underground: a long tunnel of rough rock with great crystals jutting out of its walls and
// roof, lit from inside in cyan, magenta and violet, opening into a dome of dark rock run through with glowing circuit veins, more
// crystals hanging from its roof, stalactites, crystals along its walls, and two lines of light on the floor leading up to the gate.

const radius = 48;
// The tunnel: its radius, how high its middle runs, and where it starts and ends (the dome's mouth and the far end).
export const tunnel = { far: 190, mouth: 30, radius: 9, y: 4 } as const;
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
    Math.sin(up) * r * 0.9,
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
      points.getY(n) * bump * 0.9,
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
    new PlaneGeometry(radius * 2.2, tunnel.far * 2.2),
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
    const line = new Mesh(
      new PlaneGeometry(0.25, tunnel.far),
      glow("#3fe0ff", 1.6),
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(side * 5, 0.02, tunnel.far / 2 - 4);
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
  group.add(spikes, crystals, createTunnel());
  return group;
}

// The tunnel down to the cave, and the great crystals growing out of it (and down from the dome's roof).
function createTunnel(): Group {
  const group = new Group();
  const length = tunnel.far - tunnel.mouth;
  const shape = new CylinderGeometry(
    tunnel.radius,
    tunnel.radius,
    length,
    28,
    24,
    true,
  );
  const points = shape.getAttribute("position");
  for (let n = 0; n < points.count; n += 1) {
    const bump = 1 + (scatter(n * 0.53 + 9) - 0.5) * 0.16;
    points.setXYZ(
      n,
      points.getX(n) * bump,
      points.getY(n),
      points.getZ(n) * bump,
    );
  }
  shape.computeVertexNormals();
  const rock = new Mesh(
    shape,
    clay("#2a2236", { prints: 0.15, side: BackSide }),
  );
  rock.rotation.x = Math.PI / 2;
  rock.position.set(0, tunnel.y, (tunnel.mouth + tunnel.far) / 2);
  group.add(rock);
  const place = new Object3D();
  const up = new Vector3(0, 1, 0);
  const colours = ["#7ff0ff", "#ff6ad8", "#b28cff"] as const;
  colours.forEach((colour, hue) => {
    const count = 26;
    const crystals = new InstancedMesh(
      new OctahedronGeometry(1, 0),
      glow(colour, 1.3),
      count,
    );
    for (let n = 0; n < count; n += 1) {
      const seed = n * 3 + hue;
      const along =
        tunnel.mouth +
        4 +
        scatter(seed * 7 + 1) * (tunnel.far - tunnel.mouth - 8);
      // Round the walls and roof, never the floor.
      const angle = -0.4 + scatter(seed * 5 + 2) * (Math.PI + 0.8);
      const out = new Vector3(Math.cos(angle), Math.sin(angle), 0);
      place.position.set(
        out.x * (tunnel.radius - 1.2),
        tunnel.y + out.y * (tunnel.radius - 1.2),
        along,
      );
      place.quaternion.setFromUnitVectors(up, out.clone().negate());
      const size = 0.7 + scatter(seed * 11) * 1.3;
      place.scale.set(size, size * (3 + scatter(seed) * 3), size);
      place.updateMatrix();
      crystals.setMatrixAt(n, place.matrix);
    }
    group.add(crystals);
  });
  const hanging = new InstancedMesh(
    new OctahedronGeometry(1, 0),
    glow("#b28cff", 1.1),
    14,
  );
  for (let n = 0; n < 14; n += 1) {
    const spot = onDome(
      scatter(n * 13 + 5) * Math.PI * 2,
      0.55 + scatter(n * 7) * 0.35,
      3,
    );
    place.position.copy(spot);
    place.quaternion.identity();
    const size = 1.2 + scatter(n * 3 + 1) * 1.8;
    place.scale.set(size, size * 4.5, size);
    place.updateMatrix();
    hanging.setMatrixAt(n, place.matrix);
  }
  group.add(hanging);
  return group;
}
