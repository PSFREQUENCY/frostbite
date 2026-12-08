import {
  AdditiveBlending,
  BackSide,
  CatmullRomCurve3,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";

import { clay, glow } from "../clay.ts";
import { crystalField, scatter, type CrystalSpot } from "./crystals.ts";

// The cyber cave the Fate Gate stands in, deep underground: a long tunnel of smooth dark rock, glowing veins running along it, and
// clusters of crystals growing from its walls and the foot of its walls, lit from inside in cyan, magenta and violet; it opens into a
// dome of the same rock, veined and hung with crystal clusters, with two lines of light on the floor leading up to the gate. Motes of
// light drift through all of it.

const radius = 48;
// The gate's size against the cave (its parts are drawn at a fifth of a person's scale, then made this much bigger).
export const gateScale = 3.2;
// The tunnel: its radius, how high its middle runs, and where it starts and ends (the dome's mouth and the far end).
export const tunnel = { far: 190, mouth: 30, radius: 9, y: 4 } as const;
const hues = ["#7ff0ff", "#ff7ad8", "#b89cff"] as const;

// A point on the dome's inside at `turn` round it (radians) and `rise` up it (0 at the floor, 1 at the top), and the way back in.
const onDome = (turn: number, rise: number, inset = 0): Vector3 => {
  const up = rise * (Math.PI / 2);
  const r = radius - inset;
  return new Vector3(
    Math.cos(turn) * Math.cos(up) * r,
    Math.sin(up) * r * 0.9,
    Math.sin(turn) * Math.cos(up) * r - 10,
  );
};
const inward = (spot: Vector3): Vector3 =>
  new Vector3(-spot.x, -spot.y * 0.6, -(spot.z + 10)).normalize();
// A point on the tunnel's wall at `angle` round it (0 the right-hand side, a half turn the left, a quarter the roof), `along` it.
const onTunnel = (angle: number, along: number, inset = 0): Vector3 =>
  new Vector3(
    Math.cos(angle) * (tunnel.radius - inset),
    tunnel.y + Math.sin(angle) * (tunnel.radius - inset),
    along,
  );

function rock(geometry: SphereGeometry | CylinderGeometry, by: number): void {
  const points = geometry.getAttribute("position");
  for (let n = 0; n < points.count; n += 1) {
    const bump = 1 + (scatter(n * 0.37 + by) - 0.5) * 0.05;
    points.setXYZ(
      n,
      points.getX(n) * bump,
      points.getY(n),
      points.getZ(n) * bump,
    );
  }
  geometry.computeVertexNormals();
}

function vein(points: readonly Vector3[], colour: string): Mesh {
  return new Mesh(
    new TubeGeometry(new CatmullRomCurve3([...points]), 64, 0.1, 5),
    glow(colour, 1.3),
  );
}

// Where crystals grow: along the foot of the tunnel's walls and up them, round the foot of the dome, and down from its roof.
function crystalSpots(hue: number): CrystalSpot[] {
  const spots: CrystalSpot[] = [];
  for (let n = 0; n < 22; n += 1) {
    const seed = n * 7 + hue * 31;
    const along =
      tunnel.mouth + 3 + scatter(seed + 1) * (tunnel.far - tunnel.mouth - 6);
    const side = scatter(seed + 2) > 0.5 ? 0 : Math.PI;
    const up = 0.15 + scatter(seed + 3) * 0.75;
    const angle = side === 0 ? -0.55 + up : Math.PI + 0.55 - up;
    const at = onTunnel(angle, along, 0.3);
    spots.push({
      at,
      out: new Vector3(-Math.cos(angle), -Math.sin(angle) + 0.4, 0),
      size: 0.9 + scatter(seed) * 1.6,
    });
  }
  for (let n = 0; n < 10; n += 1) {
    const seed = n * 11 + hue * 17;
    const at = onDome(
      scatter(seed) * Math.PI * 2,
      0.01,
      2 + scatter(seed + 1) * 4,
    );
    at.y = 0;
    spots.push({
      at,
      out: inward(at).setY(0.8),
      size: 1.4 + scatter(seed + 2) * 2.2,
    });
  }
  for (let n = 0; n < 6; n += 1) {
    const seed = n * 13 + hue * 7;
    const at = onDome(
      scatter(seed) * Math.PI * 2,
      0.55 + scatter(seed + 1) * 0.3,
      1,
    );
    spots.push({
      at,
      out: new Vector3(0, -1, 0).add(inward(at).multiplyScalar(0.3)),
      size: 1.2 + scatter(seed + 3) * 1.5,
    });
  }
  return spots;
}

export function createCave(): {
  readonly group: Group;
  update(time: number): void;
} {
  const group = new Group();
  const stone = clay("#1a1424", { prints: 0.03, side: BackSide });
  const shell = new SphereGeometry(
    radius,
    64,
    24,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  );
  rock(shell, 0);
  const dome = new Mesh(shell, stone);
  dome.position.z = -10;
  dome.scale.y = 0.9;
  const length = tunnel.far - tunnel.mouth;
  const tube = new CylinderGeometry(
    tunnel.radius,
    tunnel.radius,
    length,
    40,
    30,
    true,
  );
  rock(tube, 9);
  const way = new Mesh(tube, stone);
  way.rotation.x = Math.PI / 2;
  way.position.set(0, tunnel.y, (tunnel.mouth + tunnel.far) / 2);
  const floor = new Mesh(
    new PlaneGeometry(radius * 2.2, tunnel.far * 2.2),
    clay("#120d1a", { prints: 0, rim: 0 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  const ring = new Mesh(new RingGeometry(7, 7.3, 64), glow("#3fe0ff", 1.4));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.03, -4);
  group.add(dome, way, floor, ring);
  for (const side of [-1, 1]) {
    const line = new Mesh(
      new PlaneGeometry(0.2, tunnel.far),
      glow("#3fe0ff", 1.2),
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(side * 5, 0.02, tunnel.far / 2 - 4);
    group.add(line);
  }
  // Veins: up the dome from its floor, and along the tunnel's walls.
  for (let n = 0; n < 14; n += 1) {
    const start = scatter(n + 3) * Math.PI * 2;
    const points = Array.from({ length: 7 }, (_, step) =>
      onDome(
        start + (scatter(n * 7 + step) - 0.5) * 0.25 * step,
        step / 8,
        0.5,
      ),
    );
    group.add(vein(points, hues[n % 3] ?? "#7ff0ff"));
  }
  for (let n = 0; n < 8; n += 1) {
    const base = (n % 2 === 0 ? 0.3 : Math.PI - 0.3) + (scatter(n) - 0.5) * 0.6;
    const points = Array.from({ length: 9 }, (_, step) =>
      onTunnel(
        base + Math.sin(step * 0.9 + n) * 0.25,
        tunnel.mouth + (step / 8) * length,
        0.15,
      ),
    );
    group.add(vein(points, hues[n % 3] ?? "#7ff0ff"));
  }
  hues.forEach((hue, at) => group.add(crystalField(crystalSpots(at), hue)));
  const place = new Object3D();
  const drips = new InstancedMesh(
    new ConeGeometry(0.6, 5, 10),
    clay("#2c2438", { prints: 0.05 }),
    30,
  );
  for (let n = 0; n < 30; n += 1) {
    place.position.copy(
      onDome(scatter(n * 5 + 1) * Math.PI * 2, 0.5 + scatter(n * 3) * 0.4, 1.5),
    );
    place.rotation.set(Math.PI, 0, 0);
    place.scale.set(1, 0.6 + scatter(n * 11) * 0.9, 1);
    place.updateMatrix();
    drips.setMatrixAt(n, place.matrix);
  }
  group.add(drips);
  // Motes of light, drifting.
  const motes = new InstancedMesh(
    new SphereGeometry(0.06, 6, 4),
    new MeshBasicMaterial({
      blending: AdditiveBlending,
      color: "#c8fbff",
      depthWrite: false,
      fog: false,
      transparent: true,
    }),
    140,
  );
  const homes = Array.from({ length: 140 }, (_, n) =>
    n < 80
      ? onTunnel(
          scatter(n * 3) * Math.PI * 2,
          tunnel.mouth + scatter(n * 5) * length,
          2 + scatter(n * 7) * 5,
        )
      : onDome(
          scatter(n * 3) * Math.PI * 2,
          scatter(n * 5) * 0.7,
          6 + scatter(n * 7) * 30,
        ),
  );
  group.add(motes);
  return {
    group,
    update(time) {
      homes.forEach((home, n) => {
        place.position.set(
          home.x + Math.sin(time * 0.4 + n) * 0.8,
          Math.max(0.3, home.y + Math.sin(time * 0.3 + n * 1.7) * 1.2),
          home.z + Math.cos(time * 0.35 + n) * 0.8,
        );
        place.rotation.set(0, 0, 0);
        place.scale.setScalar(0.6 + Math.sin(time * 2 + n) * 0.4);
        place.updateMatrix();
        motes.setMatrixAt(n, place.matrix);
      });
      motes.instanceMatrix.needsUpdate = true;
    },
  };
}
