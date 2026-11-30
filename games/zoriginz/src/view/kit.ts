import {
  BoxGeometry,
  BufferAttribute,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// A small kit for building things out of shapes: each part is a primitive, coloured, placed and turned, and a model is all its parts merged
// into one geometry with vertex colours, so a whole building is one draw call and needs no image.
export interface Part {
  readonly colour: string;
  readonly geometry: BufferGeometry;
  readonly at?: readonly [number, number, number];
  readonly turn?: readonly [number, number, number];
  readonly scale?: readonly [number, number, number];
}

export const box = (w: number, h: number, d: number): BufferGeometry =>
  new BoxGeometry(w, h, d);
export const cylinder = (
  top: number,
  bottom: number,
  h: number,
  sides = 10,
): BufferGeometry => new CylinderGeometry(top, bottom, h, sides);
export const cone = (r: number, h: number, sides = 10): BufferGeometry =>
  new ConeGeometry(r, h, sides);
export const ball = (r: number, w = 10, h = 8): BufferGeometry =>
  new SphereGeometry(r, w, h);

// A gable roof: a triangular prism lying along x, `width` across, `rise` high from its eaves (at y 0) to its ridge, `length` long.
export function roof(
  width: number,
  rise: number,
  length: number,
): BufferGeometry {
  const prism = new CylinderGeometry(1, 1, length, 3, 1, false, Math.PI / 2);
  prism.rotateZ(Math.PI / 2);
  prism.scale(1, rise / 1.5, width / 2 / 0.866);
  prism.translate(0, (rise / 1.5) * 0.5, 0);
  return prism;
}

const matrix = new Matrix4();
const turn = new Quaternion();
const euler = new Euler();
const where = new Vector3();
const size = new Vector3();
const tone = new Color();

// One part placed, turned, scaled and painted, ready to merge (as an indexed geometry with position, normal, uv and colour).
export function placed(part: Part): BufferGeometry {
  const geometry =
    part.geometry.index === null ? part.geometry : part.geometry.toNonIndexed();
  const [x, y, z] = part.at ?? [0, 0, 0];
  const [rx, ry, rz] = part.turn ?? [0, 0, 0];
  const [sx, sy, sz] = part.scale ?? [1, 1, 1];
  matrix.compose(
    where.set(x, y, z),
    turn.setFromEuler(euler.set(rx, ry, rz)),
    size.set(sx, sy, sz),
  );
  geometry.applyMatrix4(matrix);
  tone.set(part.colour);
  const count = geometry.getAttribute("position").count;
  const colours = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1)
    colours.set([tone.r, tone.g, tone.b], index * 3);
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  if (geometry.getAttribute("uv") === undefined)
    geometry.setAttribute(
      "uv",
      new BufferAttribute(new Float32Array(count * 2), 2),
    );
  return geometry;
}

// All the parts as one geometry; an empty model is a single invisible point so callers never handle a missing one.
export function model(parts: readonly Part[]): BufferGeometry {
  const merged = mergeGeometries(parts.map(placed));
  return merged ?? placed({ colour: "#000000", geometry: box(0, 0, 0) });
}
