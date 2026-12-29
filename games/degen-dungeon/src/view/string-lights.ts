import {
  CatmullRomCurve3,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";

import { matte } from "./kit/matte.ts";

// A festoon: a cable along x hung from post to post and sagging between them, a warm bulb every half metre.
export function stringLights(
  x0: number,
  x1: number,
  y: number,
  z: number,
): Group {
  const root = new Group();
  root.name = "string-lights";
  const spans = Math.max(1, Math.round((x1 - x0) / 5));
  const at = (part: number): Vector3 => {
    const within = (part * spans) % 1;
    return new Vector3(
      x0 + (x1 - x0) * part,
      y - Math.sin(within * Math.PI) * 0.45,
      z,
    );
  };
  const points = Array.from({ length: spans * 8 + 1 }, (_, k) =>
    at(k / (spans * 8)),
  );
  const black = matte({ color: "#17181c" });
  root.add(
    new Mesh(
      new TubeGeometry(new CatmullRomCurve3(points), spans * 16, 0.012, 5),
      black,
    ),
  );
  for (let k = 0; k <= spans; k += 1) {
    const x = x0 + ((x1 - x0) * k) / spans;
    root.add(
      new Mesh(
        new TubeGeometry(
          new CatmullRomCurve3([new Vector3(x, 0, z), new Vector3(x, y, z)]),
          1,
          0.045,
          10,
        ),
        black,
      ),
    );
  }
  const count = Math.round((x1 - x0) / 0.5);
  const bulbs = new InstancedMesh(
    new SphereGeometry(0.055, 12, 10).scale(1, 1.3, 1),
    new MeshBasicMaterial({ color: "#ffdf9e", toneMapped: false }),
    count,
  );
  for (let k = 0; k < count; k += 1) {
    const { x, y: high } = at((k + 0.5) / count);
    bulbs.setMatrixAt(k, new Matrix4().makeTranslation(x, high - 0.09, z));
  }
  root.add(bulbs);
  return root;
}
