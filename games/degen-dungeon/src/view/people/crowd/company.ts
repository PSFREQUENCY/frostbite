import {
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  ShaderMaterial,
  Vector3,
  type Matrix4,
} from "three";

import type { PackedPerson } from "../body/people.ts";
import { stepsOf, type Step, type Steps } from "./steps.ts";

// A crowd, drawn at once (after the 3D people kit's crowd): one call for each kind of figure in it, however many there are. Each takes
// the steps of its movement from the picture they are written in (`steps.ts`), and carries only which row it is in, which it is going to,
// how much of it shows, and a colour of its own. Lit by the sun and the sky they are given, with a rim of sky light.
const danced = /* glsl */ `
  uniform sampler2D uSteps;
  attribute vec4 bone;
  attribute vec4 much;
  attribute vec3 rows;
  attribute float shown;
  mat4 jointAt(int row, int at) {
    vec4 a = texelFetch(uSteps, ivec2(at * 3, row), 0);
    vec4 b = texelFetch(uSteps, ivec2(at * 3 + 1, row), 0);
    vec4 c = texelFetch(uSteps, ivec2(at * 3 + 2, row), 0);
    return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0);
  }
  mat4 bodyAt(float row) {
    int r = int(row + 0.5);
    return jointAt(r, int(bone.x)) * much.x + jointAt(r, int(bone.y)) * much.y
      + jointAt(r, int(bone.z)) * much.z + jointAt(r, int(bone.w)) * much.w;
  }
`;
const vertexShader = /* glsl */ `
  ${danced}
  attribute vec4 tint;
  attribute vec3 own;
  varying vec3 vNormal;
  varying vec3 vTint;
  varying vec3 vView;
  varying float vShown;
  varying vec3 vAt;
  varying vec2 vOwn;
  void main() {
    mat4 now = bodyAt(rows.x);
    if (rows.z > 0.001) now = now * (1.0 - rows.z) + bodyAt(rows.y) * rows.z;
    mat4 body = instanceMatrix * now;
    vec4 seen = modelViewMatrix * body * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * mat3(body) * normal);
    // Each their own top; and trousers in one of five colours, going by who they are.
    float who = fract(sin(dot(own, vec3(12.9, 78.2, 37.7)) + float(gl_InstanceID) * 1.7) * 437.5);
    vec3 legs = who < 0.3 ? vec3(0.045, 0.075, 0.17) : who < 0.5 ? vec3(0.012, 0.012, 0.016)
      : who < 0.68 ? vec3(0.27, 0.19, 0.095) : who < 0.84 ? vec3(0.06, 0.075, 0.04) : vec3(0.18, 0.18, 0.2);
    vTint = tint.a > 0.75 ? own : tint.a > 0.25 ? legs : tint.rgb;
    vAt = position;
    vOwn = vec2(tint.a, fract(who * 7.3));
    vView = -seen.xyz;
    vShown = shown;
    gl_Position = projectionMatrix * seen;
  }
`;
const fragmentShader = /* glsl */ `
  uniform vec3 uSun; uniform vec3 uSunWay; uniform vec3 uSky; uniform vec3 uGround;
  varying vec3 vNormal; varying vec3 vTint; varying vec3 vView; varying float vShown;
  varying vec3 vAt; varying vec2 vOwn;
  // What a top is like: plain, striped, two colours, or with a band across the chest; all of them creased a little.
  vec3 worn(vec3 colour) {
    if (vOwn.x < 0.25) return colour;
    float crease = sin(vAt.y * 41.0 + sin(vAt.x * 23.0 + vAt.y * 9.0) * 2.4 + vAt.z * 17.0);
    colour *= 0.94 + 0.07 * crease;
    if (vOwn.x < 0.75) return colour;
    vec3 pale = mix(colour, vec3(0.86, 0.83, 0.76), 0.85);
    if (vOwn.y < 0.22) return mix(colour, pale, smoothstep(0.42, 0.5, abs(fract(vAt.y * 9.0) - 0.5) + 0.12));
    if (vOwn.y < 0.42) return mix(colour, colour * 0.3, smoothstep(-0.006, 0.006, vAt.y - 1.28));
    if (vOwn.y < 0.58) return mix(colour, pale, step(abs(vAt.y - 1.24), 0.045));
    return colour;
  }
  void main() {
    // Coming and going, they are drawn through a screen, so they need no sorting.
    if (vShown < 0.99 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) > vShown) discard;
    vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
    vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
    vec3 sun = normalize((viewMatrix * vec4(uSunWay, 0.0)).xyz);
    float rim = pow(1.0 - max(0.0, dot(n, normalize(vView))), 3.0);
    vec3 light = uSun * max(0.0, dot(n, sun) * 0.85 + 0.15) + mix(uGround, uSky, dot(n, up) * 0.5 + 0.5) * 0.8;
    gl_FragColor = vec4(worn(vTint) * light + uSky * rim * 0.18, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface Kind {
  readonly figure: BufferGeometry;
  // How many of it there may be at most.
  readonly most: number;
  readonly packed: PackedPerson;
  // Its movements already written in a picture, to share between crowds; worked out here if not.
  readonly steps?: Steps;
}
export interface Doing {
  readonly at: number;
  readonly move: Step;
  // What they were doing before it, while there is any of it left in them (`much`, 0 to 1).
  readonly was?: {
    readonly at: number;
    readonly move: Step;
    readonly much: number;
  };
}
export interface Company {
  readonly group: Group;
  // A kind there was no figure for yet.
  bring(kind: number, made: Kind): void;
  // The sun's and sky's colours, and which way the sun is.
  light(sun: string, sky: string, ground: string, way: Vector3): void;
  // Where one of a kind stands, how much of them shows (0 to 1), what they are doing, and their own colour.
  put(
    kind: number,
    slot: number,
    matrix: Matrix4,
    shown: number,
    doing: Doing,
    colour: string,
  ): void;
  // Where a hand of one of a kind is while they are doing something, from where their feet are (metres).
  hand(kind: number, doing: Doing, side: "L" | "R", out: Vector3): Vector3;
  // How many of a kind there is room for.
  room(kind: number): number;
  // How many of each kind are drawn.
  show(many: readonly number[]): void;
  settle(): void;
}

export function createCompany(
  kinds: readonly (Kind | null)[],
  moves: readonly Step[],
): Company {
  const group = new Group();
  group.name = "company";
  const uniforms = {
    uGround: { value: new Color("#3a3040") },
    uSky: { value: new Color("#8f9cc0") },
    uSteps: { value: null as unknown },
    uSun: { value: new Color("#ffe2bd") },
    uSunWay: { value: new Vector3(-0.4, 0.8, 0.5) },
  };
  const make = (
    { figure, most, packed, steps: written }: Kind,
    kind: number,
  ) => {
    const many = Math.max(1, most);
    const steps: Steps = written ?? stepsOf(packed, moves);
    const shape = new BufferGeometry();
    for (const [name, attribute] of Object.entries(figure.attributes))
      shape.setAttribute(name, attribute);
    shape.setIndex(figure.index);
    const own = {
      own: new InstancedBufferAttribute(new Float32Array(many * 3), 3),
      rows: new InstancedBufferAttribute(new Float32Array(many * 3), 3),
      shown: new InstancedBufferAttribute(new Float32Array(many).fill(1), 1),
    };
    for (const [name, attribute] of Object.entries(own))
      shape.setAttribute(name, attribute);
    const mesh = new InstancedMesh(
      shape,
      new ShaderMaterial({
        fragmentShader,
        side: DoubleSide,
        uniforms: { ...uniforms, uSteps: { value: steps.picture } },
        vertexShader,
      }),
      many,
    );
    mesh.name = `company-${String(kind)}`;
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, own, steps };
  };
  const drawn = kinds.map((one, kind) =>
    one === null ? null : make(one, kind),
  );
  const dye = new Color();
  const before = new Vector3();
  return {
    bring(kind, made) {
      drawn[kind] ??= make(made, kind);
    },
    group,
    light(sun, sky, ground, way) {
      for (const one of drawn) {
        if (one === null) continue;
        const { mesh } = one;
        const shared = mesh.material.uniforms;
        (shared.uSun?.value as Color | undefined)
          ?.set(sun)
          .multiplyScalar(0.86);
        (shared.uSky?.value as Color | undefined)?.set(sky);
        (shared.uGround?.value as Color | undefined)?.set(ground);
        (shared.uSunWay?.value as Vector3 | undefined)?.copy(way);
      }
    },
    put(kind, slot, matrix, shown, { at, move, was }, colour) {
      const one = drawn[kind];
      if (
        one === undefined ||
        one === null ||
        slot >= one.mesh.instanceMatrix.count
      )
        return;
      one.mesh.setMatrixAt(slot, matrix);
      one.own.shown.setX(slot, shown);
      dye.set(colour);
      one.own.own.setXYZ(slot, dye.r, dye.g, dye.b);
      one.own.rows.setXYZ(
        slot,
        one.steps.row(move, at),
        was === undefined ? 0 : one.steps.row(was.move, was.at),
        was?.much ?? 0,
      );
    },
    hand(kind, { at, move, was }, side, out) {
      const steps = drawn[kind]?.steps;
      if (steps === undefined) return out.set(0, 0, 0);
      steps.hand(steps.row(move, at), side, out);
      return was === undefined
        ? out
        : out.lerp(
            steps.hand(steps.row(was.move, was.at), side, before),
            was.much,
          );
    },
    room: (kind) => drawn[kind]?.mesh.instanceMatrix.count ?? 0,
    settle() {
      for (const one of drawn) {
        if (one === null) continue;
        const { mesh, own } = one;
        mesh.instanceMatrix.needsUpdate = true;
        for (const attribute of Object.values(own))
          attribute.needsUpdate = true;
      }
    },
    show(many) {
      drawn.forEach((one, kind) => {
        if (one === null) return;
        const { mesh } = one;
        mesh.count = Math.min(mesh.instanceMatrix.count, many[kind] ?? 0);
        mesh.visible = mesh.count > 0;
      });
    },
  };
}
