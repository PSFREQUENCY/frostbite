// Packs CHAOS, a partner's character on the same skeleton as Sid (so Sid's moves are his too), into the small JSON the game carries. He comes
// in two dozen pieces, some of them set on a joint rather than hung on the skeleton; here they are six, all hung on it, with a tail of
// five joints and a wing of one, so that both can move. The marks of a real brand on his shoes are left out (`plain.mjs`). Run beside a
// copy of the same packages as `pack.mjs`: node pack-chaos.mjs in.glb out.json
import console from "node:console";
import { writeFileSync } from "node:fs";
import process from "node:process";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { simplifyPrimitive, weldPrimitive } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";

import { round } from "./numbers.mjs";
import { marksOf, plain } from "./plain.mjs";
import { packShape, picture } from "./shapes.mjs";

const [, , from, to] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const root = (await io.read(from)).getRoot();
await MeshoptSimplifier.ready;

const parentOf = new Map();
for (const n of root.listNodes())
  for (const c of n.listChildren()) parentOf.set(c, n);
const skin = root.listSkins()[0];
const all = skin.listJoints();
const spare = (n) => /^(ik_|interaction|center_of_mass)/u.test(n.getName());
// The joints in the order `pack.mjs` has them.
const order = [];
const place = (n) => {
  if (order.includes(n)) return;
  const up = parentOf.get(n);
  if (up && all.includes(up)) place(up);
  order.push(n);
};
all.filter((n) => !spare(n)).forEach(place);
const named = (name) => order.findIndex((n) => n.getName() === name);

// Which of the six a piece goes in, how much of its detail stays (a drawing on cloth bends if any goes), and its paint, by what it is made of.
const cloths = {
  "Three eyes • jersey": ["jersey", 1],
  "Orchid • jersey collar": ["jersey", 1],
  "Glacier • skin & ink": ["jersey", 1],
  "Navy trim": ["jersey", 1],
  "Indigo • track fleece": ["track", 0.75],
  "Cobalt • leather": ["leather", 0.38],
  "Cobalt pile • CHAOS": ["pile", 1],
  "Lens • CHAOS": ["lens", 1],
  "Glacier • plain skin": ["painted", 0.45],
  "CHAOS • Original palette": ["painted", 0.4],
  "Orchid • Lily wing": ["painted", 1],
  "Band • CHAOS": ["painted", 0.5],
  "Cobalt • knit": ["painted", 0.5, "#f7f1e3"],
  "Cobalt • fleece": ["painted", 0.5, "#0c1529"],
  "Cobalt • lace": ["painted", 0.32, "#171b2f"],
  "Indigo • zippers": ["painted", 1, "#e0a81c"],
};
const shown = (x) => x ** (1 / 2.2);
const hex = (text) =>
  [1, 3, 5].map((k) => parseInt(text.slice(k, k + 2), 16) / 255);

// How a turn and a move (a 4 by 4, column by column) carry a point, and only its turn a direction.
const carry = (m, [x, y, z], w) =>
  [0, 1, 2].map((k) => m[k] * x + m[k + 4] * y + m[k + 8] * z + m[k + 12] * w);

// The tail along its length: where it is, share by share, by how far up its nap runs (its picture's second way).
const tail = root.listNodes().find((n) => n.getName() === "Curl • tail");
const nap = tail
  .getMesh()
  .listPrimitives()
  .find((p) => p.getAttribute("TEXCOORD_0"));
const [napAt, napUp] = [
  nap.getAttribute("POSITION"),
  nap.getAttribute("TEXCOORD_0"),
];
const long = napUp.getMax([])[1];
const line = Array.from({ length: napAt.getCount() }, (_, k) => ({
  at: carry(tail.getWorldMatrix(), napAt.getElement(k, []), 1),
  part: napUp.getElement(k, [])[1] / long,
}));
const tailJoints = 5;
const middle = (share) => {
  const near = line.filter(({ part }) => Math.abs(part - share) < 0.05);
  return [0, 1, 2].map(
    (k) => near.reduce((sum, { at }) => sum + at[k], 0) / near.length,
  );
};
const wing = root.listNodes().find((n) => n.getName() === "Plume • left");
// The joints of his own: each stands square to the world, at a place of its own, under the joint it grows from.
const extra = [
  ...Array.from({ length: tailJoints }, (_, k) => ({
    name: `tail_${String(k + 1)}`,
    under: k === 0 ? "pelvis" : `tail_${String(k)}`,
    world: middle(k / tailJoints),
  })),
  { name: "wing", under: "spine_04", world: wing.getWorldTranslation() },
];
const names = [
  ...order.map((n) => n.getName()),
  ...extra.map(({ name }) => name),
];

const kinds = new Map();
const add = (node, p) => {
  const m = p.getMaterial();
  const kind = m.getName();
  const [into, keep, flat] = cloths[kind];
  p.setAttribute("TANGENT", null);
  p.setAttribute("TEXCOORD_1", null);
  for (const t of p.listTargets()) p.removeTarget(t);
  weldPrimitive(p);
  if (keep < 1)
    simplifyPrimitive(p, {
      error: into === "painted" ? 0.004 : 0.002,
      ratio: keep,
      simplifier: MeshoptSimplifier,
    });
  const [at, nor, uv, colour, joint, held] = [
    "POSITION",
    "NORMAL",
    "TEXCOORD_0",
    "COLOR_0",
    "JOINTS_0",
    "WEIGHTS_0",
  ].map((one) => p.getAttribute(one));
  const set = joint ? null : node.getWorldMatrix();
  const factor = m.getBaseColorFactor();
  const list = kinds.get(into) ?? { corners: [], index: [] };
  kinds.set(into, list);
  const first = list.corners.length;
  const holder = parentOf.get(node);
  for (let k = 0; k < at.getCount(); k += 1) {
    const own = at.getElement(k, []);
    const where = set ? carry(set, own, 1) : own;
    const facing = nor.getElement(k, []);
    let bones, weights;
    if (joint) {
      bones = joint.getElement(k, []).map((j) => {
        let near = all[j];
        while (near && !order.includes(near)) near = parentOf.get(near);
        return Math.max(0, order.indexOf(near));
      });
      weights = held.getElement(k, []);
    } else if (node === tail) {
      // Between the two joints of the tail it is nearest along it.
      const near = line.reduce((best, one) =>
        Math.hypot(...one.at.map((x, i) => x - where[i])) <
        Math.hypot(...best.at.map((x, i) => x - where[i]))
          ? one
          : best,
      );
      const along = Math.max(0, near.part * tailJoints - 0.5);
      const low = Math.min(tailJoints - 1, Math.floor(along));
      const high = Math.min(tailJoints - 1, low + 1);
      const root0 = named("pelvis");
      const base = Math.max(0, 1 - near.part * tailJoints * 2);
      bones = [names.indexOf(`tail_${String(low + 1)}`), 0, root0, 0];
      bones[1] = names.indexOf(`tail_${String(high + 1)}`);
      const t = along - low;
      weights = [(1 - t) * (1 - base), t * (1 - base), base, 0];
    } else {
      const on = node === wing ? "wing" : holder.getName();
      bones = [names.indexOf(on), 0, 0, 0];
      weights = [1, 0, 0, 0];
    }
    const paint = flat
      ? hex(flat)
      : [0, 1, 2].map((c) =>
          shown(factor[c] * (colour ? colour.getElement(k, [])[c] : 1)),
        );
    list.corners.push({
      at: where,
      bones,
      paint,
      to: set ? carry(set, facing, 0) : facing,
      uv: uv ? uv.getElement(k, []).slice(0, 2) : [0, 0],
      weights,
    });
  }
  const index = p.getIndices().getArray();
  console.log(node.getName(), "/", kind, index.length / 3);
  for (const k of index) list.index.push(first + k);
  // His outline is a dark skin seen only from inside, so what it is in is drawn from the front alone; what is thin there has a back too.
  if (into === "painted" && m.getDoubleSided() && !kind.startsWith("Glacier")) {
    const back = list.corners.length;
    for (const one of list.corners.slice(first, back))
      list.corners.push({ ...one, to: one.to.map((x) => -x) });
    for (let k = 0; k < index.length; k += 3)
      for (const j of [k, k + 2, k + 1]) list.index.push(back + index[j]);
  }
};
for (const node of root.listNodes())
  for (const p of node.getMesh()?.listPrimitives() ?? []) add(node, p);

const texture = (part) =>
  root
    .listTextures()
    .find((t) => t.getName().includes(part))
    .getImage();
const shoe = texture("Cobalt high tops");
const marks = await marksOf(shoe);
const pictures = {
  jersey: { colour: await picture(texture("Studio jersey"), 1024, 82) },
  leather: {
    bumps: await picture(await plain(texture("AJ1 normals"), marks), 512, 72),
    colour: await picture(await plain(shoe, marks), 1024, 82),
  },
  pile: {
    bumps: await picture(texture("Brushed cobalt relief"), 256, 72),
    colour: await picture(texture("Cobalt fibre tips"), 256, 72),
  },
  track: {
    bumps: await picture(texture("Track_Knit"), 512, 72),
    colour: await picture(texture("Orchid side stripe"), 512, 82),
  },
};
const rough = {
  jersey: 0.92,
  leather: 0.48,
  lens: 0.12,
  painted: 0.58,
  pile: 0.9,
  track: 0.86,
};
const parts = [...kinds].map(([name, { corners, index }]) => {
  const drawn = pictures[name];
  // What has a picture of its own is painted only where it is not plain white.
  const tinted = corners.some(({ paint }) => paint.some((x) => x < 0.985));
  return {
    name,
    rough: rough[name],
    ...(["lens", "painted", "pile"].includes(name) ? { front: true } : {}),
    ...packShape({
      at: (v) => corners[v].at,
      bone: (v) => corners[v].bones,
      index,
      ...(tinted ? { paint: (v) => corners[v].paint } : {}),
      tile: name === "pile",
      to: (v) => corners[v].to,
      ...(drawn ? { uv: (v) => corners[v].uv } : {}),
      weight: (v) => corners[v].weights,
    }),
    ...drawn,
  };
});
const high = Math.max(
  ...[...kinds.values()].flatMap(({ corners }) =>
    corners.map(({ at }) => at[1]),
  ),
);
const text = JSON.stringify({
  own: extra.map(({ name, under, world }) => ({
    name,
    under,
    world: world.map((v) => round(v)),
  })),
  parts,
});
writeFileSync(to, text);
console.log("bytes", text.length, "top", round(high, 1000));
