import {
  Color,
  Group,
  InstancedMesh,
  Mesh,
  Matrix4,
  type BufferGeometry,
} from "three";

import data from "./data/kit.json" with { type: "json" };
import { kitMaterial, type KitMaterial } from "./material.ts";
import { partsOf, unpack, type Packed } from "./shape.ts";

// The modelled things by name, each unpacked the first time it is wanted: `whole` for many drawn at once (their glass dark, as from the
// street), and `single` for one thing seen close, its glass clear and its moving parts on their own.
export type KitName = keyof typeof data;
const packs: Readonly<Record<string, Packed>> = data;
const made = new Map<string, BufferGeometry>();

export function whole(name: KitName): BufferGeometry {
  const known = made.get(name);
  if (known !== undefined) return known;
  const pack = packs[name];
  if (pack === undefined) throw new Error(`no model called ${name}`);
  // A door that swings is drawn only for the one being got into: the rest have its seams in their sides.
  const every = unpack(pack);
  const shape =
    pack.spans.doorway === undefined
      ? every
      : (partsOf(every, pack, (one) => !one.startsWith("door")) ?? every);
  shape.name = `kit-${name}`;
  raw.set(name, every);
  made.set(name, shape);
  return shape;
}
const raw = new Map<string, BufferGeometry>();
const everyPart = (name: KitName): BufferGeometry => {
  const all = whole(name);
  return raw.get(name) ?? all;
};
export function part(name: KitName, wanted: string): BufferGeometry | null {
  const key = `${name}/${wanted}`;
  const known = made.get(key);
  if (known !== undefined) return known;
  const pack = packs[name];
  const shape =
    pack === undefined
      ? null
      : partsOf(everyPart(name), pack, (one) => one === wanted);
  if (shape !== null) made.set(key, shape);
  return shape;
}

// The materials everything shares: one for solids and one for clear glass.
let shared: {
  readonly glass: KitMaterial;
  readonly solid: KitMaterial;
} | null = null;
export const sharedKit = () =>
  (shared ??= { glass: kitMaterial({ glass: true }), solid: kitMaterial() });

const cast = (mesh: Mesh): Mesh => {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

// One thing seen close: its body in `paint`, clear glass, and each moving part a mesh called after it.
export function single(
  name: KitName,
  paint = kitMaterial(),
  glass = sharedKit().glass,
): Group {
  const group = new Group();
  group.name = name;
  for (const one of Object.keys(packs[name]?.spans ?? {})) {
    const shape = part(name, one);
    if (shape === null) continue;
    // Clear glass, on its own or in something that moves (a door's window).
    const glazed = one.endsWith("glass");
    const mesh = new Mesh(shape, glazed ? glass : paint);
    mesh.name = one;
    group.add(glazed ? mesh : cast(mesh));
  }
  return group;
}

// Many of one thing, each at its own place and in its own paint. `clear` draws its glass as glass, at one more draw. Only those within
// `reach` metres of whoever is looking are drawn (`keepNear`): a chair in a shop across the city costs nothing.
export type Placed = readonly [at: Matrix4, paint: string];
interface Crowd {
  readonly colours: readonly Color[];
  // Not drawn nearer than this: the full one is there.
  readonly from: number;
  readonly mesh: InstancedMesh;
  readonly places: readonly Placed[];
  readonly reach: number;
}
// What has a plainer copy of itself for far off, and how far that is.
const plain: Partial<Record<KitName, KitName>> = {
  palm: "palm-far",
  tree: "tree-far",
};
const whereFar = 38;
const crowds = new Set<Crowd>();
export function many(
  name: KitName,
  places: readonly Placed[],
  clear = false,
  reach = 60,
): Group {
  const group = new Group();
  group.name = `many-${name}`;
  const colours = places.map(([, paint]) => new Color(paint));
  const add = (
    shape: BufferGeometry | null,
    material: KitMaterial,
    from = 0,
    to = reach,
  ): void => {
    if (shape === null || places.length === 0) return;
    const mesh = new InstancedMesh(shape, material, places.length);
    mesh.name = `${name}-${material.name}`;
    places.forEach(([at], k) => {
      mesh.setMatrixAt(k, at);
      mesh.setColorAt(k, colours[k] ?? new Color("#ffffff"));
    });
    group.add(material === sharedKit().glass ? mesh : cast(mesh));
    if (places.length > 1) {
      mesh.frustumCulled = false;
      crowds.add({ colours, from, mesh, places, reach: to });
    }
  };
  if (clear && packs[name]?.spans.glass !== undefined) {
    add(part(name, "body"), sharedKit().solid);
    add(part(name, "glass"), sharedKit().glass);
  } else if (plain[name] !== undefined && reach > whereFar) {
    add(whole(name), sharedKit().solid, 0, whereFar);
    add(whole(plain[name]), sharedKit().solid, whereFar);
  } else add(whole(name), sharedKit().solid);
  return group;
}

// One thing in its paint, for a group that is moved about as a whole.
export const one = (name: KitName, paint = "#ffffff", clear = false): Group =>
  many(name, [[new Matrix4(), paint]], clear);

// Draws only what is near a place, looked at again each time it has moved a few metres.
const seen = { x: Number.NaN, z: Number.NaN };
export function keepNear(x: number, z: number): void {
  if (Math.hypot(x - seen.x, z - seen.z) < 3) return;
  Object.assign(seen, { x, z });
  for (const { colours, from, mesh, places, reach } of crowds) {
    let count = 0;
    places.forEach(([at], k) => {
      const [ax = 0, az = 0] = [at.elements[12], at.elements[14]];
      const gap = Math.hypot(ax - x, az - z);
      if (gap > reach || gap <= from) return;
      mesh.setMatrixAt(count, at);
      mesh.setColorAt(count, colours[k] ?? new Color("#ffffff"));
      count += 1;
    });
    mesh.count = count;
    mesh.visible = count > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  }
}
