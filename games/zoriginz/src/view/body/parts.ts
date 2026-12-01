import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Quaternion,
  Vector3,
} from "three";

// The cloth a person wears over the melted body: tubes through rings (a robe's skirt, a cloak, an apron) whose vertices are shared
// between joints, by ring or by where round the ring they are. Every piece carries the attributes the body's material reads (position,
// normal, colour and the joints it follows), so a person's pieces merge into one mesh on the same skeleton as the body.
export type Skin = readonly [number, number, number, number];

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
  colour: string,
  skins: (index: number) => Skin,
): BufferGeometry {
  const count = geometry.getAttribute("position").count;
  const colours = new Float32Array(count * 3);
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  tone.set(colour);
  for (let index = 0; index < count; index += 1) {
    colours.set([tone.r, tone.g, tone.b], index * 3);
    const [a, b, wa, wb] = skins(index);
    skinIndex.set([a, b, 0, 0], index * 4);
    skinWeight.set([wa, wb, 0, 0], index * 4);
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.setAttribute("skinIndex", new BufferAttribute(skinIndex, 4));
  geometry.setAttribute("skinWeight", new BufferAttribute(skinWeight, 4));
  return geometry;
}

const up = new Vector3(0, 1, 0);

// A tube through rings, each an ellipse across its own axis; `arc` keeps only part of the way round (an open sheet such as a cloak).
export function tube(
  rings: readonly Ring[],
  colour: string,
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
  return finish(geometry, colour, (index) => skins[index] ?? [0, 0, 1, 0]);
}
