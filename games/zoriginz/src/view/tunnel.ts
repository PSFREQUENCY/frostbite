import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// The village tunnel in the scene: on the surface, each stretch's way in (a hatch by the well, a door in the forge's hearth, a hatch in
// the granary's trough, a grate on the well for air, steps down by the shrine, the bell on the watch, a hatch out in the fields); under
// it, the lantern-lit passages from the well to each, and the grain store. The passages are drawn through the land, glowing, when the
// tunnel is shown (after a stretch is dug, or when the village goes under), and hidden otherwise.
const depth = 2.6;
const earth = new MeshStandardMaterial({ color: "#5a4030", roughness: 0.95 });
const timber = new MeshStandardMaterial({ color: "#6b4a2e", roughness: 0.8 });
const iron = new MeshStandardMaterial({
  color: "#7a6a52",
  metalness: 0.6,
  roughness: 0.45,
});
export const passage = new MeshBasicMaterial({
  blending: AdditiveBlending,
  color: "#ffb46a",
  depthTest: false,
  depthWrite: false,
  opacity: 0,
  transparent: true,
});
const lamp = new MeshBasicMaterial({
  blending: AdditiveBlending,
  color: "#fff0b0",
  depthTest: false,
  depthWrite: false,
  opacity: 0,
  transparent: true,
});

// How strongly the passages show through the land, 0 to 1.
export function revealTunnels(amount: number): void {
  const shown = Math.max(0, Math.min(1, amount));
  passage.opacity = shown * 0.55;
  lamp.opacity = shown;
  passage.visible = shown > 0.01;
  lamp.visible = shown > 0.01;
}

type Spot = { readonly x: number; readonly z: number };

// Where each stretch comes up, by the place's works (falling back to a spot round the square when a work is missing).
export function mouthsOf(doors: ReadonlyMap<number, Spot>): readonly Spot[] {
  const at = (work: number, fallback: Spot, toward = 0.82): Spot => {
    const door = doors.get(work);
    return door === undefined
      ? fallback
      : { x: door.x * toward, z: door.z * toward };
  };
  return [
    { x: 2.4, z: 1.4 },
    at(1, { x: -9, z: 6 }, 0.95),
    at(2, { x: 8, z: -6 }),
    at(1, { x: -8, z: 5 }),
    { x: -1.6, z: -1.8 },
    at(4, { x: 0, z: -12 }),
    at(5, { x: 12, z: 10 }, 0.95),
    { x: -38, z: 22 },
  ];
}

function surface(
  stretch: number,
  spot: Spot,
  ground: (x: number, z: number) => number,
): Mesh[] {
  const y = ground(spot.x, spot.z);
  const place = (mesh: Mesh, dy = 0): Mesh => {
    mesh.position.set(spot.x, y + dy, spot.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };
  switch (stretch) {
    case 0:
    case 7:
      return [
        place(new Mesh(new BoxGeometry(1.3, 0.12, 1.3), timber), 0.06),
        place(new Mesh(new BoxGeometry(0.12, 0.2, 1.1), iron), 0.14),
      ];
    case 2:
      return [
        place(new Mesh(new BoxGeometry(1.1, 1.2, 0.3), earth), 0.6),
        place(new Mesh(new BoxGeometry(0.7, 0.9, 0.32), timber), 0.45),
      ];
    case 3:
      return [place(new Mesh(new BoxGeometry(2.2, 0.6, 0.8), timber), 0.3)];
    case 4:
      return [
        place(new Mesh(new CylinderGeometry(0.22, 0.26, 1.4, 10), iron), 0.7),
      ];
    case 5:
      return [0, 1, 2].map((step) =>
        place(
          new Mesh(new BoxGeometry(1.4, 0.18, 0.5), earth),
          0.09 - step * 0.18,
        ),
      );
    case 6: {
      const bell = place(
        new Mesh(
          new SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
          iron,
        ),
        6.4,
      );
      return [
        place(new Mesh(new CylinderGeometry(0.09, 0.11, 6.6, 6), timber), 3.3),
        bell,
      ];
    }
    default:
      return [];
  }
}

export function createTunnel(
  level: number,
  doors: ReadonlyMap<number, Spot>,
  ground: (x: number, z: number) => number,
): Group {
  const group = new Group();
  if (level <= 0) return group;
  const mouths = mouthsOf(doors).slice(0, level);
  const tubes: BufferGeometry[] = [];
  const lamps: BufferGeometry[] = [];
  const well = new Vector3(0, ground(0, 0) - depth, 0);
  mouths.forEach((spot, stretch) => {
    for (const mesh of surface(stretch, spot, ground)) group.add(mesh);
    // Each passage runs from the well's chamber, bending as dug passages do, to under its way in, then up to it.
    const under = new Vector3(spot.x, ground(spot.x, spot.z) - depth, spot.z);
    const bend = well
      .clone()
      .lerp(under, 0.5)
      .add(
        new Vector3(
          (stretch % 2 === 0 ? 1 : -1) * 2.5,
          -0.4,
          stretch % 3 === 0 ? 2 : -2,
        ),
      );
    const up = new Vector3(spot.x, ground(spot.x, spot.z) - 0.3, spot.z);
    tubes.push(
      new TubeGeometry(
        new CatmullRomCurve3([well, bend, under, up]),
        32,
        0.5,
        6,
        false,
      ),
    );
    for (const t of [0.25, 0.55, 0.85]) {
      const light = new CatmullRomCurve3([well, bend, under]).getPoint(t);
      lamps.push(
        new SphereGeometry(0.18, 8, 6).translate(
          light.x,
          light.y + 0.35,
          light.z,
        ),
      );
    }
  });
  if (level >= 2) {
    const store = mouths[1] ?? { x: -9, z: 6 };
    tubes.push(
      new BoxGeometry(5, 2, 4).translate(
        store.x,
        ground(store.x, store.z) - depth,
        store.z,
      ),
    );
  }
  tubes.push(new SphereGeometry(1.6, 12, 8).translate(well.x, well.y, well.z));
  const network = new Mesh(
    mergeGeometries(tubes) ?? new BufferGeometry(),
    passage,
  );
  const lights = new Mesh(mergeGeometries(lamps) ?? new BufferGeometry(), lamp);
  network.renderOrder = 10;
  lights.renderOrder = 11;
  network.frustumCulled = false;
  lights.frustumCulled = false;
  group.add(network, lights);
  return group;
}
