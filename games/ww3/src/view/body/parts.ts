import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";

// The small pieces a wrestler wears over the melted body: rigid ones that follow one joint (an eye, a lid, a hat, a hammer in a fist)
// and tubes through rings (lips, a robe's skirt, a cape) whose vertices are shared between joints, by ring or by where round the ring
// they are. Every piece carries the attributes the body's material reads (position, normal, colour, soft or hard bands, shine, glow,
// how much ink line, and the joints it follows), so all of a wrestler's pieces merge into one mesh on the same skeleton as the body.
export type Skin = readonly [number, number, number, number];

// A piece's paint: its colour, soft bands like skin (1) or hard like cloth (0), gold or chrome (metal 1), how brightly it glows, and how
// much ink line it takes (0 for a pupil, 1 for a hat).
export interface Paint {
  readonly colour: string;
  readonly soft?: number;
  readonly metal?: number;
  readonly shine?: number;
  readonly ink?: number;
}

export interface Ring {
  readonly at: Vector3;
  readonly rx: number;
  readonly rz: number;
  // The joints a vertex follows, by its angle round the ring (0 is toward +x, a quarter turn toward +z, in the ring's own frame).
  readonly skin: (angle: number) => Skin;
}

const tone = new Color();

function finish(
  geometry: BufferGeometry,
  paint: Paint,
  skins: (index: number) => Skin,
): BufferGeometry {
  const count = geometry.getAttribute("position").count;
  const colours = new Float32Array(count * 3);
  const soft = new Float32Array(count).fill(paint.soft ?? 0);
  const metal = new Float32Array(count).fill(paint.metal ?? 0);
  const shine = new Float32Array(count).fill(paint.shine ?? 0);
  const inked = new Float32Array(count).fill(paint.ink ?? 1);
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  tone.set(paint.colour);
  for (let index = 0; index < count; index += 1) {
    colours.set([tone.r, tone.g, tone.b], index * 3);
    const [a, b, wa, wb] = skins(index);
    skinIndex.set([a, b, 0, 0], index * 4);
    skinWeight.set([wa, wb, 0, 0], index * 4);
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.setAttribute("soft", new BufferAttribute(soft, 1));
  geometry.setAttribute("metal", new BufferAttribute(metal, 1));
  geometry.setAttribute("shine", new BufferAttribute(shine, 1));
  geometry.setAttribute("inked", new BufferAttribute(inked, 1));
  geometry.setAttribute("skinIndex", new BufferAttribute(skinIndex, 4));
  geometry.setAttribute("skinWeight", new BufferAttribute(skinWeight, 4));
  geometry.deleteAttribute("uv");
  return geometry;
}

// A rigid piece: a primitive placed by `local` in a joint's frame, the joint standing at `world` in the bound pose.
export function rigid(
  primitive: BufferGeometry,
  local: Matrix4,
  world: Matrix4,
  bone: number,
  paint: Paint,
): BufferGeometry {
  const geometry =
    primitive.index === null ? primitive.clone() : primitive.toNonIndexed();
  geometry.applyMatrix4(new Matrix4().multiplyMatrices(world, local));
  return finish(geometry, paint, () => [bone, 0, 1, 0]);
}

const up = new Vector3(0, 1, 0);

// A tube through rings, each an ellipse across its own axis; `arc` keeps only part of the way round (an open sheet such as a cloak).
export function tube(
  rings: readonly Ring[],
  paint: Paint,
  sides = 12,
  arc: readonly [number, number] = [0, Math.PI * 2],
): BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const skins: Skin[] = [];
  const frames = rings.map((ring, index) => {
    const next = rings[Math.min(index + 1, rings.length - 1)] ?? ring;
    const back = rings[Math.max(index - 1, 0)] ?? ring;
    const axis = next.at.clone().sub(back.at);
    return new Quaternion().setFromUnitVectors(
      up,
      axis.lengthSq() > 0 ? axis.normalize() : up,
    );
  });
  const point = (
    ring: Ring,
    side: number,
    turn: Quaternion,
  ): { readonly n: Vector3; readonly p: Vector3; readonly skin: Skin } => {
    const angle = arc[0] + ((arc[1] - arc[0]) * side) / sides;
    const n = new Vector3(
      Math.cos(angle) / ring.rx,
      0,
      Math.sin(angle) / ring.rz,
    )
      .normalize()
      .applyQuaternion(turn);
    const p = new Vector3(
      Math.cos(angle) * ring.rx,
      0,
      Math.sin(angle) * ring.rz,
    )
      .applyQuaternion(turn)
      .add(ring.at);
    return { n, p, skin: ring.skin(angle) };
  };
  for (let index = 0; index < rings.length - 1; index += 1) {
    const a = rings[index];
    const b = rings[index + 1];
    const fa = frames[index];
    const fb = frames[index + 1];
    if (
      a === undefined ||
      b === undefined ||
      fa === undefined ||
      fb === undefined
    )
      continue;
    for (let side = 0; side < sides; side += 1) {
      const quad = [
        point(a, side, fa),
        point(b, side, fb),
        point(b, side + 1, fb),
        point(a, side + 1, fa),
      ];
      for (const corner of [0, 1, 2, 0, 2, 3]) {
        const vertex = quad[corner];
        if (vertex === undefined) continue;
        positions.push(vertex.p.x, vertex.p.y, vertex.p.z);
        normals.push(vertex.n.x, vertex.n.y, vertex.n.z);
        skins.push(vertex.skin);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(positions), 3),
  );
  geometry.setAttribute(
    "normal",
    new BufferAttribute(new Float32Array(normals), 3),
  );
  return finish(geometry, paint, (index) => skins[index] ?? [0, 0, 1, 0]);
}

// A ring that follows one or two joints all the way round.
export const ringOf = (
  at: Vector3,
  rx: number,
  rz: number,
  skin: Skin,
): Ring => ({ at, rx, rz, skin: () => skin });
