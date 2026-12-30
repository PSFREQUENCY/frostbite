// A part of a guest as the game carries it (`src/view/heroes/guest-body.ts` opens it): every number squeezed into a byte or two of its own
// range, and the pictures as WebP.
import { Buffer } from "node:buffer";
import console from "node:console";
import sharp from "sharp";

import { b64, round } from "./numbers.mjs";

export async function picture(image, side, quality) {
  const out = await sharp(Buffer.from(image))
    .resize(side, side, { fit: "fill" })
    .removeAlpha()
    .webp({ quality, effort: 6 })
    .toBuffer();
  console.log("picture", side, out.length);
  return `data:image/webp;base64,${out.toString("base64")}`;
}

// The corners an index names, each asked for by its number: where it is, which way it faces, its place on the picture, its four joints and
// how much each holds it, and, where it has one, its own paint (red, green and blue as a screen shows them, 0 to 1). A picture laid over
// and over (`tile`) keeps the range of its places beside them.
export function packShape({ at, bone, index, paint, tile, to, uv, weight }) {
  const used = [...new Set(index)];
  const slot = new Map(used.map((v, k) => [v, k]));
  const n = used.length;
  const [lo, hi] = [
    [9, 9, 9],
    [-9, -9, -9],
  ];
  for (const v of used)
    at(v).forEach((x, k) => {
      lo[k] = Math.min(lo[k], x);
      hi[k] = Math.max(hi[k], x);
    });
  const sheet = tile ? [99, 99, -99, -99] : [0, 0, 1, 1];
  if (tile)
    for (const v of used)
      uv(v).forEach((x, k) => {
        sheet[k] = Math.min(sheet[k], x);
        sheet[k + 2] = Math.max(sheet[k + 2], x);
      });
  const P = new Uint16Array(n * 3),
    N = new Int8Array(n * 3),
    U = new Uint16Array(n * 2),
    J = new Uint8Array(n * 4),
    W = new Uint8Array(n * 4),
    C = new Uint8Array(n * 3);
  used.forEach((v, k) => {
    at(v).forEach((x, i) => {
      P[k * 3 + i] = Math.round(((x - lo[i]) / (hi[i] - lo[i])) * 65535);
    });
    to(v).forEach((x, i) => {
      N[k * 3 + i] = Math.round(x * 127);
    });
    if (uv)
      uv(v)
        .slice(0, 2)
        .forEach((x, i) => {
          const part = (x - sheet[i]) / (sheet[i + 2] - sheet[i]);
          U[k * 2 + i] = Math.round(Math.min(1, Math.max(0, part)) * 65535);
        });
    if (paint)
      paint(v).forEach((x, i) => {
        C[k * 3 + i] = Math.round(Math.min(1, Math.max(0, x)) * 255);
      });
    const joints = bone(v),
      ws = weight(v);
    const sum = ws.reduce((a, b) => a + b, 0) || 1;
    let left = 255;
    ws.forEach((x, i) => {
      J[k * 4 + i] = joints[i];
      W[k * 4 + i] =
        i === 3 ? left : Math.min(left, Math.round((x / sum) * 255));
      left -= W[k * 4 + i];
    });
  });
  const I = Uint16Array.from(index, (v) => slot.get(v));
  console.log(n, "corners", I.length / 3, "triangles");
  return {
    lo: lo.map((x) => round(x)),
    hi: hi.map((x) => round(x)),
    at: b64(P),
    to: b64(N),
    ...(uv ? { uv: b64(U) } : {}),
    ...(tile ? { tile: sheet.map((x) => round(x)) } : {}),
    ...(paint ? { paint: b64(C) } : {}),
    bone: b64(J),
    weight: b64(W),
    index: b64(I),
  };
}
