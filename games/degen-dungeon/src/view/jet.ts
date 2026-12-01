import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  SphereGeometry,
} from "three";

import { toonSteps } from "./textures.ts";

// A jet for Nakasato Airport (`airport.ts`), built in code: a white fuselage with a coloured stripe and tail, lit windows, swept-back
// wings with their engines, a tailplane and its wheels, nose to -z.
const toon = (color: string): MeshToonMaterial =>
  new MeshToonMaterial({ color, gradientMap: toonSteps });
export function jetOf(livery: string): Group {
  const jet = new Group();
  const white = toon("#f4f8ff");
  const paint = toon(livery);
  const part = (mesh: Mesh, x: number, y: number, z: number): Mesh => {
    mesh.position.set(x, y, z);
    jet.add(mesh);
    return mesh;
  };
  part(
    new Mesh(new CylinderGeometry(1.2, 1.2, 15, 16), white),
    0,
    2.2,
    0,
  ).rotation.x = Math.PI / 2;
  part(
    new Mesh(new SphereGeometry(1.2, 16, 10), white),
    0,
    2.2,
    -7.5,
  ).scale.set(1, 1, 1.8);
  part(new Mesh(new ConeGeometry(1.2, 3, 16), white), 0, 2.4, 9).rotation.x =
    Math.PI / 2;
  part(new Mesh(new BoxGeometry(17, 0.25, 3), white), 0, 1.8, 0.5);
  part(new Mesh(new BoxGeometry(6, 0.2, 1.6), white), 0, 2.6, 9.4);
  part(new Mesh(new BoxGeometry(0.25, 3.4, 2.6), paint), 0, 4.2, 9.2);
  part(new Mesh(new BoxGeometry(2.46, 0.25, 13), paint), 0, 2.2, -0.5);
  part(
    new Mesh(
      new BoxGeometry(2.46, 0.18, 9),
      new MeshBasicMaterial({ color: "#bff3ff", toneMapped: false }),
    ),
    0,
    2.75,
    -1,
  );
  for (const side of [-4.4, 4.4]) {
    const engine = part(
      new Mesh(new CylinderGeometry(0.55, 0.5, 2.6, 12), toon("#c9ced6")),
      side,
      1.25,
      -0.2,
    );
    engine.rotation.x = Math.PI / 2;
  }
  for (const [x, z] of [
    [0, -5.5],
    [-1.4, 1],
    [1.4, 1],
  ] as const)
    part(
      new Mesh(new CylinderGeometry(0.3, 0.3, 0.25, 10), toon("#11131c")),
      x,
      0.3,
      z,
    ).rotation.z = Math.PI / 2;
  return jet;
}
