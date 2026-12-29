import {
  BoxGeometry,
  Float32BufferAttribute,
  MeshStandardMaterial,
  Vector3,
  type BufferGeometry,
  type Matrix4,
  type MeshStandardMaterialParameters,
} from "three";

import { skins } from "../glass.ts";

// Everything in the city that is put together in code is finished here: a real surface, lit by the sun and the sky's reflection, with the
// small unevenness of a real thing, and boxes whose edges are rounded off by the same couple of centimetres however they are stretched.
const edges = `
#include <begin_vertex>
if (dot(inset, inset) > 0.5) {
  vec3 stretch = matteScale();
  vec3 half_ = abs(position) * 2.0 * stretch;
  float round_ = min(0.03, 0.2 * min(half_.x, min(half_.y, half_.z)));
  transformed -= inset * round_ / max(stretch, vec3(0.0001));
}
`;
const scaleOf = `
attribute vec3 inset;
varying vec3 vMatte;
vec3 matteScale() {
  mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = m * instanceMatrix;
#endif
  return vec3(length(m[0].xyz), length(m[1].xyz), length(m[2].xyz));
}
`;
const grain = `
#include <color_fragment>
{
  vec3 cell = vMatte * 3.0;
  float worn = matteNoise(cell) * 0.6 + matteNoise(cell * 5.3) * 0.4;
  diffuseColor.rgb *= 0.93 + 0.12 * worn;
}
`;
const noise = `
varying vec3 vMatte;
float matteHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float matteNoise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(matteHash(i), matteHash(i + vec3(1,0,0)), f.x), mix(matteHash(i + vec3(0,1,0)), matteHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(matteHash(i + vec3(0,0,1)), matteHash(i + vec3(1,0,1)), f.x), mix(matteHash(i + vec3(0,1,1)), matteHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
`;

export function matte(
  look: MeshStandardMaterialParameters = {},
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    envMap: skins().sky,
    envMapIntensity: 0.55,
    metalness: 0.05,
    roughness: 0.62,
    ...look,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${scaleOf}`)
      .replace(
        "#include <beginnormal_vertex>",
        "#include <beginnormal_vertex>\nif (dot(inset, inset) > 0.5) objectNormal *= matteScale();",
      )
      .replace("#include <begin_vertex>", edges)
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvec4 mattePlace = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nmattePlace = instanceMatrix * mattePlace;\n#endif\nvMatte = (modelMatrix * mattePlace).xyz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${noise}`)
      .replace("#include <color_fragment>", grain);
  };
  material.customProgramCacheKey = () => "matte";
  return material;
}

const axes = ["getX", "getY", "getZ"] as const;
// A box with its edges rounded off (by `matte`; under any other material it is a plain box): its six sides, and between them a strip along
// each edge and a small triangle at each corner, which have no size until the edges are drawn in.
export function softBox(w = 1, h = 1, d = 1): BoxGeometry {
  const shape = new BoxGeometry(w, h, d);
  const place = shape.getAttribute("position");
  const normal = shape.getAttribute("normal");
  const inset: number[] = [];
  // Each corner's three points, by the way the corner lies and the side the point is on.
  const corner = new Map<string, number>();
  for (let k = 0; k < place.count; k += 1) {
    const signs = axes.map((axis) => Math.sign(place[axis](k)));
    const side = axes.findIndex((axis) => Math.abs(normal[axis](k)) > 0.5);
    corner.set(`${signs.join()}:${String(side)}`, k);
    inset.push(...signs.map((sign, axis) => (axis === side ? 0 : sign)));
  }
  const at = (signs: readonly number[], side: number): number =>
    corner.get(`${signs.join()}:${String(side)}`) ?? 0;
  const faces = Array.from(shape.index?.array ?? []);
  const many = faces.length;
  const face = (
    a: number,
    b: number,
    c: number,
    out: readonly number[],
  ): void => {
    // Seen from outside: worked out on a box whose edges are already drawn in.
    const p = [a, b, c].map((k) =>
      axes.map((axis, i) => place[axis](k) * 2 - (inset[k * 3 + i] ?? 0) * 0.2),
    );
    const [p0 = [], p1 = [], p2 = []] = p;
    const u = p1.map((value, i) => value - (p0[i] ?? 0));
    const v = p2.map((value, i) => value - (p0[i] ?? 0));
    const cross = [0, 1, 2].map(
      (i) =>
        (u[(i + 1) % 3] ?? 0) * (v[(i + 2) % 3] ?? 0) -
        (u[(i + 2) % 3] ?? 0) * (v[(i + 1) % 3] ?? 0),
    );
    const facing = cross.reduce(
      (sum, value, i) => sum + value * (out[i] ?? 0),
      0,
    );
    if (facing >= 0) faces.push(a, b, c);
    else faces.push(a, c, b);
  };
  for (let along = 0; along < 3; along += 1) {
    const [one, other] = [(along + 1) % 3, (along + 2) % 3];
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const end = (way: number): number[] =>
          [0, 1, 2].map((axis) =>
            axis === along ? way : axis === one ? s : t,
          );
        const out = end(0);
        const [a, b] = [at(end(-1), one), at(end(1), one)];
        const [c, e] = [at(end(-1), other), at(end(1), other)];
        face(a, b, e, out);
        face(a, e, c, out);
      }
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) {
        const signs = [x, y, z];
        face(at(signs, 0), at(signs, 1), at(signs, 2), signs);
      }
  shape.setIndex(faces);
  shape.addGroup(many, faces.length - many, 0);
  shape.setAttribute("inset", new Float32BufferAttribute(inset, 3));
  return shape;
}

// A shape put where a matrix says for good, a soft box with its edges drawn in as `matte` would draw them there.
export function placedBox(
  shape: BufferGeometry,
  matrix: Matrix4,
): BufferGeometry {
  const made = shape.clone();
  const inset = made.getAttribute("inset");
  if (inset !== undefined) {
    const place = made.getAttribute("position");
    const normal = made.getAttribute("normal");
    const size = new Vector3().setFromMatrixScale(matrix);
    const p = new Vector3();
    const n = new Vector3();
    const way = new Vector3();
    for (let k = 0; k < place.count; k += 1) {
      p.fromBufferAttribute(place, k);
      way.fromBufferAttribute(inset, k);
      const round = Math.min(
        0.03,
        0.4 *
          Math.min(
            Math.abs(p.x) * size.x,
            Math.abs(p.y) * size.y,
            Math.abs(p.z) * size.z,
          ),
      );
      p.sub(way.multiplyScalar(round).divide(size));
      place.setXYZ(k, p.x, p.y, p.z);
      n.fromBufferAttribute(normal, k).multiply(size);
      normal.setXYZ(k, n.x, n.y, n.z);
    }
    made.deleteAttribute("inset");
    made.clearGroups();
  }
  return made.applyMatrix4(matrix);
}
