// The sums of packing a guest (`pack.mjs`): numbers kept short, arrays as text, and turns: one eased into another, one after another, and
// what they do to a point.
import { Buffer } from "node:buffer";

export const b64 = (typed) =>
  Buffer.from(typed.buffer, typed.byteOffset, typed.byteLength).toString(
    "base64",
  );
export const round = (n, k = 1e5) => Math.round(n * k) / k;
export const slerp = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const s = d < 0 ? -1 : 1;
  const o = a.map((x, k) => x + (b[k] * s - x) * t);
  const l = Math.hypot(...o);
  return o.map((x) => x / l);
};
export const sample = (times, values, width, t) => {
  let k = 0;
  while (k < times.length - 2 && times[k + 1] <= t) k += 1;
  const span = times[k + 1] - times[k] || 1;
  const u = Math.min(1, Math.max(0, (t - times[k]) / span));
  const a = [...values.slice(k * width, (k + 1) * width)],
    b = [...values.slice((k + 1) * width, (k + 2) * width)];
  return b.length < width
    ? a
    : width === 4
      ? slerp(a, b, u)
      : a.map((x, i) => x + (b[i] - x) * u);
};
export const mul = (a, b) => {
  const [ax, ay, az, aw] = a,
    [bx, by, bz, bw] = b;
  return [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
};
export const spin = (q, v) => {
  const r = mul(mul(q, [...v, 0]), [-q[0], -q[1], -q[2], q[3]]);
  return r.slice(0, 3);
};
