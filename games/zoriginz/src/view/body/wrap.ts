import {
  type Material,
  Mesh,
  type Object3D,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { Face } from "./face.ts";
import { inked, toon } from "./toon.ts";

// A wrap: cloth wound over the whole of the hair, piled high at the crown and the back, its folds running round the head on a slant.
// Its lower edge runs clean round the head, from just under the hairline over the brow, over the tops of the ears, down to the nape;
// it is knotted over the brow.
export function wrap(
  parent: Object3D,
  face: Face,
  colour: string,
  owned: Material[],
): void {
  const head = face.head;
  const L = head.layout;
  const front = L.brow + 0.26;
  const back = L.eyes - 0.12;
  const centre = head.skull.centre;
  const shellAt = (direction: Vector3, out: Vector3): Vector3 => {
    head.surface(direction, out, true);
    // Which way round the head the point is (0 straight ahead), and how high the edge comes there.
    const angle = Math.atan2(out.x, out.z - centre.z);
    const edge = front + ((back - front) * (1 - Math.cos(angle))) / 2;
    const up = Math.max(0, direction.y);
    const fold = 0.022 * Math.sin(11 * (direction.y * 0.9 + angle * 0.45));
    out.addScaledVector(
      direction,
      0.08 + up * 0.2 + up * Math.max(0, -direction.z) * 0.38 + fold,
    );
    if (out.y >= edge) return out;
    // Below the edge, the cloth is turned up under it, against the head, so the edge is one clean line.
    const across = new Vector3(Math.sin(angle), 0, Math.cos(angle));
    let inside = 0;
    let outside = 1.8;
    for (let step = 0; step < 12; step += 1) {
      const mid = (inside + outside) / 2;
      const at = new Vector3(0, edge, centre.z).addScaledVector(across, mid);
      if (head.distance(at, true) < 0) inside = mid;
      else outside = mid;
    }
    return out.set(0, edge, centre.z).addScaledVector(across, inside + 0.07);
  };
  const ball = new SphereGeometry(1, 48, 32);
  ball.deleteAttribute("uv");
  ball.deleteAttribute("normal");
  const geometry = mergeVertices(ball);
  const position = geometry.getAttribute("position");
  const direction = new Vector3();
  const at = new Vector3();
  for (let index = 0; index < position.count; index += 1) {
    direction.fromBufferAttribute(position, index).normalize();
    const placed = face.place(shellAt(direction, at));
    position.setXYZ(index, placed.x, placed.y, placed.z);
  }
  geometry.computeVertexNormals();
  const cloth = toon({ color: colour, rim: 0.2 });
  const shell = new Mesh(geometry, cloth);
  shell.castShadow = true;
  inked(shell, 0.003);
  parent.add(shell);
  // The knot: two lobes of the cloth's ends, standing out over the brow.
  const middle = face.place(
    shellAt(new Vector3(0, 0.86, 0.5).normalize(), new Vector3()),
  );
  for (const s of [1, -1]) {
    const lobe = new Mesh(new SphereGeometry(face.size * 0.2, 14, 10), cloth);
    lobe.position.copy(middle).add(new Vector3(s * face.size * 0.15, 0, 0));
    lobe.scale.set(1.25, 0.72, 0.8);
    lobe.rotation.z = s * 0.6;
    inked(lobe, 0.0025);
    parent.add(lobe);
  }
  owned.push(cloth);
}
