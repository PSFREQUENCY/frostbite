// Packs a rigged GLB (a partner's character) into the small JSON the game carries: its skeleton, its two or so parts made lighter, their
// pictures as WebP, and the moves the game uses, sampled at a steady rate. Run beside a copy of @gltf-transform/{core,extensions,functions},
// meshoptimizer and sharp: node pack.mjs in.glb out.json
import { Buffer } from "node:buffer";
import console from "node:console";
import { writeFileSync } from "node:fs";
import process from "node:process";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { simplify, weld } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

import { b64, round } from "./numbers.mjs";
import { packMoves } from "./moves.mjs";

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

const picture = async (texture, side, quality, channels = {}) => {
  let one = sharp(Buffer.from(texture.getImage()))
    .resize(side, side, { fit: "fill" })
    .removeAlpha();
  const out = await one.webp({ quality, effort: 6, ...channels }).toBuffer();
  console.log("picture", side, out.length);
  return `data:image/webp;base64,${out.toString("base64")}`;
};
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
    const index = p.getIndices().getArray();
    const used = [...new Set(index)];
    const slot = new Map(used.map((v, k) => [v, k]));
    const n = used.length;
    const lo = [9, 9, 9],
      hi = [-9, -9, -9];
    const v3 = [],
      v4 = [];
    for (const v of used) {
      at.getElement(v, v3);
      v3.forEach((x, k) => {
        lo[k] = Math.min(lo[k], x);
        hi[k] = Math.max(hi[k], x);
      });
    }
    const P = new Uint16Array(n * 3),
      N = new Int8Array(n * 3),
      U = new Uint16Array(n * 2),
      J = new Uint8Array(n * 4),
      W = new Uint8Array(n * 4);
    used.forEach((v, k) => {
      at.getElement(v, v3).forEach((x, i) => {
        P[k * 3 + i] = Math.round(((x - lo[i]) / (hi[i] - lo[i])) * 65535);
      });
      nor.getElement(v, v3).forEach((x, i) => {
        N[k * 3 + i] = Math.round(x * 127);
      });
      uv.getElement(v, v3)
        .slice(0, 2)
        .forEach((x, i) => {
          U[k * 2 + i] = Math.round(Math.min(1, Math.max(0, x)) * 65535);
        });
      const js = [...j.getElement(v, v4)],
        ws = w.getElement(v, []);
      const sum = ws.reduce((a, b) => a + b, 0) || 1;
      let left = 255;
      ws.forEach((x, i) => {
        let near = all[js[i]];
        while (near && !order.includes(near)) near = parentOf.get(near);
        J[k * 4 + i] = Math.max(0, order.indexOf(near));
        W[k * 4 + i] =
          i === 3 ? left : Math.min(left, Math.round((x / sum) * 255));
        left -= W[k * 4 + i];
      });
    });
    const I = Uint16Array.from(index, (v) => slot.get(v));
    const m = p.getMaterial();
    const part = {
      name: m.getName(),
      lo: lo.map((x) => round(x)),
      hi: hi.map((x) => round(x)),
      at: b64(P),
      to: b64(N),
      uv: b64(U),
      bone: b64(J),
      weight: b64(W),
      index: b64(I),
      colour: await picture(m.getBaseColorTexture(), 1024, 80),
    };
    if (m.getNormalTexture())
      part.bumps = await picture(m.getNormalTexture(), 512, 72);
    if (m.getMetallicFactor() > 0)
      part.metal = await picture(m.getMetallicRoughnessTexture(), 256, 80);
    parts.push(part);
    console.log(part.name, n, "corners", I.length / 3, "triangles");
  }
}
const out = packMoves(root, order, bones);
const text = JSON.stringify({ bones, moves: out, parts });
writeFileSync(to, text);
console.log("bytes", text.length);
