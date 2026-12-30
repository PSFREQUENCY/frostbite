// Packs a rigged GLB (a partner's character) into the small JSON the game carries: its skeleton, its two or so parts made lighter, their
// pictures as WebP, and the moves the game uses, sampled at a steady rate. Run beside a copy of @gltf-transform/{core,extensions,functions},
// meshoptimizer and sharp: node pack.mjs in.glb out.json
import console from "node:console";
import { writeFileSync } from "node:fs";
import process from "node:process";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { simplify, weld } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";

import { packMoves } from "./moves.mjs";
import { round } from "./numbers.mjs";
import { packShape, picture } from "./shapes.mjs";

const [, , from, to, keep = "0.45"] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(from);
const root = doc.getRoot();
for (const mesh of root.listMeshes())
  for (const p of mesh.listPrimitives()) {
    for (const t of p.listTargets()) p.removeTarget(t);
    p.setAttribute("TANGENT", null);
  }
await MeshoptSimplifier.ready;
await doc.transform(
  weld(),
  simplify({
    simplifier: MeshoptSimplifier,
    ratio: Number(keep),
    error: 0.0012,
    lockBorder: false,
  }),
);

// Skin that is under cloth is never seen, but shows through it in a bent knee: what looks out at the inside of a garment close by goes, all
// but the edge of it at a hem.
const cover = [];
const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
const cornersOf = (p) => {
  const at = p.getAttribute("POSITION");
  return Array.from({ length: at.getCount() }, (_, k) => at.getElement(k, []));
};
const [cloth, skinned] = primitives;
{
  const c = cornersOf(cloth),
    i = cloth.getIndices().getArray();
  for (let k = 0; k < i.length; k += 3)
    cover.push([c[i[k]], c[i[k + 1]], c[i[k + 2]]]);
  const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const covered = (from, way) =>
    cover.some(([a, b, d]) => {
      const e = minus(b, a),
        f = minus(d, a),
        h = cross(way, f),
        q = dot(e, h);
      if (Math.abs(q) < 1e-12) return false;
      const s = minus(from, a),
        u = dot(s, h) / q;
      if (u < 0 || u > 1) return false;
      const g = cross(s, e),
        v = dot(way, g) / q;
      if (v < 0 || u + v > 1) return false;
      const t = dot(f, g) / q;
      return t > -0.004 && t < 0.09;
    });
  const at = cornersOf(skinned),
    normal = skinned.getAttribute("NORMAL");
  const hid = at.map((p, k) => covered(p, normal.getElement(k, [])));
  const skinIndex = skinned.getIndices().getArray();
  // Corners within two centimetres of a corner that is seen are kept.
  const seen = at.filter((_, k) => !hid[k]);
  const deep = at.map(
    (p, k) => hid[k] && !seen.some((s) => Math.hypot(...minus(s, p)) < 0.02),
  );
  const kept = [];
  for (let k = 0; k < skinIndex.length; k += 3)
    if (!(
      deep[skinIndex[k]] &&
      deep[skinIndex[k + 1]] &&
      deep[skinIndex[k + 2]]
    ))
      kept.push(skinIndex[k], skinIndex[k + 1], skinIndex[k + 2]);
  console.log("skin triangles", skinIndex.length / 3, "seen", kept.length / 3);
  skinned.getIndices().setArray(new Uint32Array(kept));
}

const nodes = root.listNodes();
const parentOf = new Map();
for (const n of nodes) for (const c of n.listChildren()) parentOf.set(c, n);
const skin = root.listSkins()[0];
const all = skin.listJoints();
const inverse = skin.getInverseBindMatrices().getArray();
const spare = (n) => /^(ik_|interaction|center_of_mass)/u.test(n.getName());
// Parents before their children.
const order = [];
const place = (n) => {
  if (order.includes(n)) return;
  const up = parentOf.get(n);
  if (up && all.includes(up)) place(up);
  order.push(n);
};
all.filter((n) => !spare(n)).forEach(place);
const bones = order.map((n) => ({
  name: n.getName(),
  parent: order.indexOf(parentOf.get(n)),
  at: n.getTranslation().map((v) => round(v)),
  turn: n.getRotation().map((v) => round(v, 1e6)),
  bind: [...inverse.slice(all.indexOf(n) * 16, all.indexOf(n) * 16 + 16)]
    .filter((_, k) => k % 4 !== 3)
    .map((v) => round(v, 1e6)),
}));

const parts = [];
for (const node of nodes) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  for (const p of mesh.listPrimitives()) {
    const at = p.getAttribute("POSITION"),
      nor = p.getAttribute("NORMAL"),
      uv = p.getAttribute("TEXCOORD_0"),
      j = p.getAttribute("JOINTS_0"),
      w = p.getAttribute("WEIGHTS_0");
    const slotOf = (joint) => {
      let near = all[joint];
      while (near && !order.includes(near)) near = parentOf.get(near);
      return Math.max(0, order.indexOf(near));
    };
    const shape = packShape({
      at: (v) => at.getElement(v, []),
      bone: (v) => j.getElement(v, []).map(slotOf),
      index: p.getIndices().getArray(),
      to: (v) => nor.getElement(v, []),
      uv: (v) => uv.getElement(v, []),
      weight: (v) => w.getElement(v, []),
    });
    const m = p.getMaterial();
    const part = {
      name: m.getName(),
      ...shape,
      colour: await picture(m.getBaseColorTexture().getImage(), 1024, 80),
    };
    if (m.getNormalTexture())
      part.bumps = await picture(m.getNormalTexture().getImage(), 512, 72);
    if (m.getMetallicFactor() > 0)
      part.metal = await picture(
        m.getMetallicRoughnessTexture().getImage(),
        256,
        80,
      );
    parts.push(part);
    console.log(part.name);
  }
}
const out = packMoves(root, order, bones);
const text = JSON.stringify({ bones, moves: out, parts });
writeFileSync(to, text);
console.log("bytes", text.length);
