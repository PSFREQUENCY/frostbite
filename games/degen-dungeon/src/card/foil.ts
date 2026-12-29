import type { Emblem, Metal } from "../page/emblems.ts";

// What a share card is made of: a night-blue stock with a rose of fine lines printed into it and light broken into colours across it, a
// frame of bevelled metal with a stud at each corner, and the medallion struck in the same metal, set into the frame like a crest.
export type Pen = CanvasRenderingContext2D;
export const metals: Readonly<
  Record<
    Metal,
    { readonly deep: string; readonly glow: string; readonly light: string }
  >
> = {
  gold: { deep: "#5a3a06", glow: "#ffd166", light: "#fff1c2" },
  ice: { deep: "#0d3550", glow: "#7fe8ff", light: "#e6fbff" },
  iris: { deep: "#3a1458", glow: "#ff8bf0", light: "#ffe2fb" },
  silver: { deep: "#2c3440", glow: "#d9e4f0", light: "#ffffff" },
};
const full = Math.PI * 2;

// Polished metal: bands of light and dark from one corner to the other.
export function polished(
  pen: Pen,
  metal: Metal,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): CanvasGradient {
  const { deep, glow, light } = metals[metal];
  const bands = pen.createLinearGradient(x0, y0, x1, y1);
  for (const [at, colour] of [
    [0, light],
    [0.14, glow],
    [0.3, deep],
    [0.44, glow],
    [0.52, light],
    [0.62, glow],
    [0.8, deep],
    [0.92, glow],
    [1, light],
  ] as const)
    bands.addColorStop(at, colour);
  return bands;
}

const rainbow = [
  "rgb(120 240 255 / 0)",
  "rgb(120 240 255 / 0.2)",
  "rgb(190 140 255 / 0.22)",
  "rgb(255 130 210 / 0.2)",
  "rgb(255 214 120 / 0.16)",
  "rgb(255 214 120 / 0)",
] as const;

export function stock(
  pen: Pen,
  metal: Metal,
  wide: number,
  high: number,
): void {
  const { deep, glow } = metals[metal];
  const night = pen.createLinearGradient(0, 0, wide * 0.4, high);
  night.addColorStop(0, "#1b1147");
  night.addColorStop(0.55, "#0a0d2b");
  night.addColorStop(1, deep);
  pen.fillStyle = night;
  pen.fillRect(0, 0, wide, high);
  // The rose: a wreath of petals drawn over and over, each turned a little on from the last, as a banknote's is.
  pen.save();
  pen.strokeStyle = glow;
  pen.lineWidth = 1.1;
  pen.globalAlpha = 0.13;
  for (let turn = 0; turn < 26; turn += 1) {
    pen.beginPath();
    for (let step = 0; step <= 220; step += 1) {
      const a = (step / 220) * full;
      const far = 330 + turn * 11 + 62 * Math.sin(9 * a + turn * 0.24);
      const [x, y] = [
        wide / 2 + Math.cos(a) * far,
        high * 0.74 + Math.sin(a) * far * 0.72,
      ];
      if (step === 0) pen.moveTo(x, y);
      else pen.lineTo(x, y);
    }
    pen.stroke();
  }
  pen.restore();
  // Light falling across it in broken colours.
  for (const from of [-0.35, 0.45]) {
    const across = pen.createLinearGradient(
      wide * from,
      0,
      wide * (from + 0.75),
      high * 0.55,
    );
    rainbow.forEach((colour, index) =>
      across.addColorStop(index / (rainbow.length - 1), colour),
    );
    pen.fillStyle = across;
    pen.fillRect(0, 0, wide, high);
  }
}

// A bevelled band of metal round a box, bright on its lit edge and dark inside.
export function band(
  pen: Pen,
  metal: Metal,
  [x, y, w, h]: readonly [number, number, number, number],
  thick: number,
  corner: number,
): void {
  pen.save();
  pen.lineWidth = thick;
  pen.strokeStyle = polished(pen, metal, x, y, x + w, y + h);
  pen.shadowColor = "rgb(0 0 0 / 0.7)";
  pen.shadowBlur = thick * 1.4;
  pen.beginPath();
  pen.roundRect(x, y, w, h, corner);
  pen.stroke();
  pen.shadowBlur = 0;
  for (const [off, colour] of [
    [-thick / 2 + 1, "rgb(255 255 255 / 0.75)"],
    [thick / 2 - 1, "rgb(0 0 0 / 0.55)"],
  ] as const) {
    pen.lineWidth = 2;
    pen.strokeStyle = colour;
    pen.beginPath();
    pen.roundRect(x + off, y + off, w - off * 2, h - off * 2, corner - off);
    pen.stroke();
  }
  pen.restore();
}

// The frame round the whole card: a broad band, a hairline inside it, and a cut stone at each corner.
export function frame(
  pen: Pen,
  metal: Metal,
  wide: number,
  high: number,
): void {
  band(pen, metal, [19, 19, wide - 38, high - 38], 26, 44);
  const { glow, light } = metals[metal];
  pen.save();
  pen.strokeStyle = glow;
  pen.globalAlpha = 0.6;
  pen.lineWidth = 2;
  pen.beginPath();
  pen.roundRect(42, 42, wide - 84, high - 84, 26);
  pen.stroke();
  pen.globalAlpha = 1;
  for (const x of [46, wide - 46])
    for (const y of [46, high - 46]) {
      pen.fillStyle = "#0b0a22";
      pen.beginPath();
      pen.arc(x, y, 17, 0, full);
      pen.fill();
      const stone = pen.createRadialGradient(x - 4, y - 5, 1, x, y, 13);
      stone.addColorStop(0, "#ffffff");
      stone.addColorStop(0.35, light);
      stone.addColorStop(1, glow);
      pen.fillStyle = stone;
      pen.beginPath();
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * full + full / 16;
        pen.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12);
      }
      pen.closePath();
      pen.fill();
    }
  pen.restore();
}

// The medallion: a milled rim, a ring of beads, a dished face, and the emblem raised on it.
export function medallion(
  pen: Pen,
  metal: Metal,
  emblem: Emblem,
  [x, y]: readonly [number, number],
  r: number,
): void {
  const { deep, glow, light } = metals[metal];
  pen.save();
  pen.shadowColor = glow;
  pen.shadowBlur = r * 0.35;
  pen.fillStyle = polished(pen, metal, x - r, y - r, x + r, y + r);
  pen.beginPath();
  const teeth = 72;
  for (let k = 0; k < teeth * 2; k += 1) {
    const a = (k / (teeth * 2)) * full;
    const far = k % 2 === 0 ? r : r * 0.965;
    pen.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  pen.closePath();
  pen.fill();
  pen.shadowBlur = 0;
  pen.fillStyle = deep;
  pen.beginPath();
  pen.arc(x, y, r * 0.87, 0, full);
  pen.fill();
  pen.fillStyle = light;
  for (let k = 0; k < 40; k += 1) {
    const a = (k / 40) * full;
    pen.beginPath();
    pen.arc(
      x + Math.cos(a) * r * 0.81,
      y + Math.sin(a) * r * 0.81,
      r * 0.022,
      0,
      full,
    );
    pen.fill();
  }
  const dish = pen.createRadialGradient(
    x - r * 0.25,
    y - r * 0.35,
    r * 0.05,
    x,
    y,
    r * 0.76,
  );
  dish.addColorStop(0, light);
  dish.addColorStop(0.5, glow);
  dish.addColorStop(1, deep);
  pen.fillStyle = dish;
  pen.beginPath();
  pen.arc(x, y, r * 0.74, 0, full);
  pen.fill();
  // Raised: a lit edge up and left of it, a dark one down and right.
  const path = new Path2D(emblem.d);
  const size = r * 0.88;
  for (const [off, colour] of [
    [-1.6, "rgb(255 255 255 / 0.85)"],
    [1.8, "rgb(0 0 0 / 0.45)"],
    [0, deep],
  ] as const) {
    pen.save();
    pen.translate(x - size / 2 + off, y - size / 2 + off);
    pen.scale(size / 100, size / 100);
    pen.fillStyle = colour;
    pen.strokeStyle = colour;
    pen.lineWidth = 8;
    pen.lineCap = "round";
    pen.lineJoin = "round";
    if (emblem.stroke === true) pen.stroke(path);
    else pen.fill(path, "evenodd");
    pen.restore();
  }
  pen.restore();
}
