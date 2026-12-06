import {
  InstancedMesh,
  Matrix4,
  Object3D,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Bone,
  type BufferGeometry,
} from "three";

import type { Look } from "../../roster/looks.ts";
import { clay } from "../clay.ts";
import { ball, coil, cone, pill } from "../shapes.ts";
import type { HeadPlan } from "./heads.ts";
import { at } from "./joints.ts";
import { skullSpace, type Kit, type Put } from "./kit.ts";
import type { Dress } from "./palette.ts";
import { shade } from "./palette.ts";

// Hair, in the skull's own space (a ball of radius 1, the face toward +z). Coily hair grows out, not down: an afro or a puff is a cloud
// of thousands of tight coils (one instanced mesh riding the head), thickest at its outer shell so its outline reads soft and fuzzy,
// over a darker cap at the roots. Locs, braids and twists hang as tubes; fades, slicks and bobs are sculpted caps that leave the face.

// A fixed scatter, so a wrestler's hair is the same every time it is built.
export function scatter(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

// A cap over the top and back of the skull that stops above the brows: part of a ball, tipped back (or only its right half).
const caps = new Map<string, BufferGeometry>();
function capShape(reach: number, half = false): BufferGeometry {
  const key = `${String(reach)}${half ? "h" : ""}`;
  const known = caps.get(key);
  if (known !== undefined) return known;
  const made = half
    ? new SphereGeometry(1, 12, 14, -Math.PI / 2, Math.PI, 0, Math.PI * reach)
    : new SphereGeometry(1, 22, 14, 0, Math.PI * 2, 0, Math.PI * reach);
  caps.set(key, made);
  return made;
}

export function cap(put: Put, colour: string, size = 1.07, reach = 0.6): void {
  put(capShape(reach), { colour, ink: 0.7 }, { at: [0, 0.04, -0.03], size: [size, size, size], turn: [-0.42, 0, 0] });
}

// A cloud of coils round a centre (skull units), `count` of them, mostly in the outer shell.
function coilCloud(look: Look, centre: readonly [number, number, number], radius: readonly [number, number, number], count: number, seed: number): InstancedMesh {
  const mesh = new InstancedMesh(coil(), clay(look.hairColour, { prints: 0.06, rim: 0.3 }), Math.max(1, count));
  const next = scatter(seed);
  const matrix = new Matrix4();
  const turn = new Quaternion();
  const where = new Vector3();
  const axis = new Vector3();
  const size = new Vector3();
  for (let index = 0; index < mesh.count; index += 1) {
    const u = next() * 2 - 1;
    const angle = next() * Math.PI * 2;
    const round = Math.sqrt(1 - u * u);
    const shell = 0.7 + Math.sqrt(next()) * 0.32;
    where.set(
      centre[0] + round * Math.cos(angle) * radius[0] * shell,
      centre[1] + u * radius[1] * shell,
      centre[2] + round * Math.sin(angle) * radius[2] * shell,
    );
    turn.setFromAxisAngle(axis.set(next() - 0.5, next() - 0.5, next() - 0.5).normalize(), next() * Math.PI * 2);
    const scale = (0.6 + next() * 0.8) * 0.075;
    size.set(scale, scale, scale * 1.4);
    matrix.compose(where, turn, size);
    mesh.setMatrixAt(index, matrix);
  }
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

// Hanging strands round the back of the head: locs, braids.
function strands(put: Put, colour: string, count: number, length: number, thick: number): void {
  for (let index = 0; index < count; index += 1) {
    const angle = Math.PI * 0.5 + (index / Math.max(1, count - 1) - 0.5) * Math.PI * 1.45;
    const x = Math.cos(angle) * 0.92;
    const z = -Math.sin(angle) * 0.92;
    put(pill(), { colour, ink: 0.5 }, { at: [x, -length * 0.42, z - 0.05], size: [thick, length / 3, thick], turn: [-0.12 * Math.sign(z || 1), 0, -x * 0.3] });
  }
}

export interface Hair {
  // The coil clouds, riding the head joint (none for most hair).
  readonly attached: Object3D[];
}

export function hairOf(kit: Kit, plan: HeadPlan, look: Look, dress: Dress, bones: readonly Bone[], amount: number): Hair {
  const space = skullSpace(kit.frame, plan.crown.centre, plan.crown.radii);
  const put = kit.on("head", space);
  const hair = dress.hair;
  const roots = shade(look.hairColour, 0.62);
  const coils = Math.round(2_400 * amount);
  const attached: Object3D[] = [];
  const cloud = (centre: readonly [number, number, number], radius: readonly [number, number, number], count: number, seed: number): void => {
    const holder = new Object3D();
    space.decompose(holder.position, holder.quaternion, holder.scale);
    holder.add(coilCloud(look, centre, radius, count, seed));
    bones[at("head")]?.add(holder);
    attached.push(holder);
  };
  switch (look.hair) {
    case "fade":
      cap(put, roots, 1.03, 0.56);
      cap(put, hair, 1.06, 0.42);
      break;
    case "short":
    case "slick":
      cap(put, hair, 1.07, 0.58);
      if (look.hair === "slick") put(pill(), { colour: hair }, { at: [0, 0.98, 0.1], size: [0.22, 0.32, 0.22], turn: [Math.PI / 2 - 0.4, 0, 0] });
      break;
    case "afro":
      cap(put, roots);
      cloud([0, 0.5, -0.12], [1.55, 1.3, 1.45], coils, 7);
      break;
    case "puffs":
      cap(put, roots);
      for (const side of [1, -1]) {
        cloud([side * 0.82, 0.9, -0.12], [0.72, 0.7, 0.72], Math.round(coils * 0.5), side > 0 ? 3 : 5);
        put(ball(1), { colour: dress.accent }, { at: [side * 0.62, 0.62, -0.1], size: [0.2, 0.2, 0.2] });
      }
      break;
    case "curly":
      cap(put, roots);
      cloud([0, 0.42, -0.12], [1.15, 0.88, 1.15], Math.round(coils * 0.45), 11);
      break;
    case "locs":
    case "braids":
      cap(put, hair);
      strands(put, hair, look.hair === "locs" ? 13 : 7, 2.1, look.hair === "locs" ? 0.11 : 0.14);
      break;
    case "twists":
      cap(put, hair);
      for (let index = 0; index < 16; index += 1) {
        const a = index * 2.4;
        put(pill(), { colour: hair }, { at: [Math.sin(a) * 0.72, 0.82 + Math.cos(index * 1.3) * 0.12, Math.cos(a) * 0.6 - 0.12], size: [0.12, 0.13, 0.12], turn: [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6] });
      }
      break;
    case "long":
    case "bob":
    case "ponytail":
      cap(put, hair, 1.08, 0.62);
      if (look.hair === "ponytail") {
        put(pill(), { colour: hair }, { at: [0, 0.1, -1.3], size: [0.3, 0.6, 0.3], turn: [0.55, 0, 0] });
        put(ball(1), { colour: dress.accent }, { at: [0, 0.42, -1.02], size: [0.16, 0.16, 0.16] });
        break;
      }
      for (const side of [1, -1])
        put(pill(), { colour: hair }, { at: [side * 0.86, look.hair === "bob" ? -0.3 : -0.75, -0.18], size: [0.3, look.hair === "bob" ? 0.32 : 0.75, 0.5] });
      if (look.hair === "long") put(pill(), { colour: hair }, { at: [0, -0.8, -0.72], size: [0.82, 0.8, 0.36] });
      break;
    case "bun":
      cap(put, hair);
      put(ball(1), { colour: hair }, { at: [0, 1.02, -0.4], size: [0.44, 0.44, 0.44] });
      break;
    case "spiky":
    case "mohawk":
      if (look.hair === "spiky") cap(put, hair, 1.05, 0.55);
      for (let index = 0; index < 7; index += 1) {
        const spread = look.hair === "mohawk" ? 0 : (index - 3) * 0.32;
        put(cone(), { colour: hair }, { at: [Math.sin(spread) * 0.8, 0.95, (index - 3) * 0.27 - 0.05], size: [0.2, 0.78, 0.2], turn: [-(index - 3) * 0.2, 0, -spread] });
      }
      break;
    case "leafy":
      for (let index = 0; index < 9; index += 1)
        put(ball(1), { colour: index % 3 === 0 ? shade(look.hairColour, 1.3) : hair }, { at: [Math.sin(index * 2.1) * 0.75, 0.78 + Math.cos(index * 1.7) * 0.25, Math.cos(index * 2.1) * 0.7 - 0.12], size: [0.5, 0.4, 0.5] });
      break;
    case "split":
      cap(put, hair);
      put(capShape(0.6, true), { colour: dress.second }, { at: [0, 0.04, -0.03], size: [1.08, 1.08, 1.08], turn: [-0.42, 0, 0] });
      break;
    default:
      break;
  }
  return { attached };
}
