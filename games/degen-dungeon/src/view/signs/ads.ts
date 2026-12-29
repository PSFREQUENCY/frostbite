import type { CanvasTexture } from "three";

import { hash } from "../hash.ts";
import {
  dots,
  fit,
  neonWords,
  pictureOf,
  setLines,
  sweep,
  type Pen,
} from "./pen.ts";

// The billboards' pictures: six ways of selling something, each drawn to its own line, big enough to read across an avenue. None is for
// a real thing.
type Scene = (
  pen: Pen,
  w: number,
  h: number,
  text: string,
  salt: number,
) => void;
const disc = (pen: Pen, x: number, y: number, r: number, ink: string): void => {
  pen.fillStyle = ink;
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
};
// Heavy letters standing on their own thick shadow.
const block = (
  pen: Pen,
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  ink: string,
  under: string,
): void => {
  const words = fit(pen, text, "Bungee", w, h, 4, 1.02);
  const deep = Math.max(3, words.size * 0.09);
  pen.fillStyle = under;
  for (let k = deep; k > 0; k -= 1)
    setLines(
      pen,
      words,
      "Bungee",
      x + k,
      y + k,
      (line, lx, ly) => pen.fillText(line, lx, ly),
      1.02,
    );
  pen.fillStyle = ink;
  setLines(
    pen,
    words,
    "Bungee",
    x,
    y,
    (line, lx, ly) => pen.fillText(line, lx, ly),
    1.02,
  );
};
const palm = (pen: Pen, x: number, foot: number, tall: number): void => {
  pen.lineCap = "round";
  pen.strokeStyle = "#1b1030";
  pen.lineWidth = tall * 0.045;
  pen.beginPath();
  pen.moveTo(x, foot);
  pen.quadraticCurveTo(
    x + tall * 0.12,
    foot - tall * 0.5,
    x + tall * 0.04,
    foot - tall,
  );
  pen.stroke();
  for (let k = 0; k < 7; k += 1) {
    const way = Math.PI + (k / 6) * Math.PI;
    const [cx, cy] = [x + tall * 0.04, foot - tall];
    pen.lineWidth = tall * 0.035;
    pen.beginPath();
    pen.moveTo(cx, cy);
    pen.quadraticCurveTo(
      cx + Math.cos(way) * tall * 0.3,
      cy + Math.sin(way) * tall * 0.3,
      cx + Math.cos(way) * tall * 0.46,
      cy + tall * 0.12,
    );
    pen.stroke();
  }
};
const sunset: Scene = (pen, w, h, text) => {
  sweep(pen, ["#2a1458", "#b7307b", "#ff7a45", "#ffd166"], w, h);
  disc(pen, w * 0.5, h * 0.66, h * 0.36, "#fff0a8");
  pen.fillStyle = "#b7307b";
  for (let k = 0; k < 6; k += 1)
    pen.fillRect(0, h * (0.62 + k * 0.055), w, h * (0.006 + k * 0.004));
  pen.fillStyle = "#1b1030";
  pen.fillRect(0, h * 0.93, w, h * 0.07);
  palm(pen, w * 0.08, h, h * 0.8);
  palm(pen, w * 0.93, h, h * 0.66);
  block(pen, text, w / 2, h * 0.45, w * 0.72, h * 0.62, "#ffffff", "#3a1560");
};
const pop: Scene = (pen, w, h, text, salt) => {
  const [ground, dot, ink] = (
    [
      ["#ffd11a", "#ff9d00", "#e0162b"],
      ["#39d0ff", "#1897e6", "#ffffff"],
      ["#ff5d8f", "#d92f6b", "#fff3a8"],
    ] as const
  )[salt % 3] ?? ["#ffd11a", "#ff9d00", "#e0162b"];
  pen.fillStyle = ground;
  pen.fillRect(0, 0, w, h);
  dots(pen, dot, w, h, h * 0.06);
  // A burst behind the words.
  pen.beginPath();
  for (let k = 0; k < 40; k += 1) {
    const out = k % 2 === 0 ? 1 : 0.8;
    const way = (k / 40) * Math.PI * 2;
    pen.lineTo(
      w / 2 + Math.cos(way) * w * 0.48 * out,
      h / 2 + Math.sin(way) * h * 0.52 * out,
    );
  }
  pen.closePath();
  pen.fillStyle = "#17131f";
  pen.fill();
  block(pen, text, w / 2, h * 0.5, w * 0.66, h * 0.56, ink, "#6b0f3a");
};
const skyline: Scene = (pen, w, h, text, salt) => {
  sweep(pen, ["#04121f", "#0b3a52", "#1fa7a0"], w, h);
  for (let k = 0; k < 34; k += 1) {
    const wide = w * (0.02 + hash(k, salt, 4) * 0.035);
    const tall = h * (0.12 + hash(k, salt, 5) * 0.4);
    const x = hash(k, salt, 6) * w;
    pen.fillStyle = k % 2 === 0 ? "#062331" : "#0a2f3f";
    pen.fillRect(x, h - tall, wide, tall);
    pen.fillStyle = "rgba(255, 221, 140, 0.75)";
    for (let y = h - tall + 6; y < h - 6; y += 9)
      if (hash(k, Math.round(y), 7) > 0.45) pen.fillRect(x + 3, y, wide - 6, 3);
  }
  const words = fit(pen, text, "Tilt Neon", w * 0.86, h * 0.6);
  neonWords(pen, words, "Tilt Neon", "#ff4fa3", w / 2, h * 0.42);
};
const stripes: Scene = (pen, w, h, text, salt) => {
  const ink = salt % 2 === 0 ? "#e23a2e" : "#1454d8";
  pen.fillStyle = "#f6efe0";
  pen.fillRect(0, 0, w, h);
  pen.save();
  pen.translate(w * 0.8, h / 2);
  pen.rotate(-0.5);
  pen.fillStyle = ink;
  for (let k = 0; k < 9; k += 1)
    pen.fillRect(-w * 0.2 + k * w * 0.075, -h * 2, w * 0.036, h * 4);
  pen.restore();
  const words = fit(pen, text, "Bebas Neue", w * 0.62, h * 0.7, 4, 0.92);
  pen.fillStyle = "#15171c";
  pen.textAlign = "left";
  setLines(
    pen,
    words,
    "Bebas Neue",
    w * 0.05,
    h * 0.5,
    (line, x, y) => pen.fillText(line, x, y),
    0.92,
  );
  pen.textAlign = "center";
  pen.fillStyle = ink;
  pen.fillRect(w * 0.05, h * 0.92, w * 0.3, h * 0.025);
};
const space: Scene = (pen, w, h, text, salt) => {
  sweep(pen, ["#070318", "#1d0f4a", "#51217c"], w, h);
  for (let k = 0; k < 140; k += 1)
    disc(
      pen,
      hash(k, salt, 1) * w,
      hash(k, salt, 2) * h,
      0.6 + hash(k, salt, 3) * 1.8,
      "#ffffff",
    );
  disc(pen, w * 0.84, h * 0.42, h * 0.3, "#fff2c2");
  for (const [x, y, r] of [
    [0.8, 0.36, 0.05],
    [0.88, 0.5, 0.07],
    [0.84, 0.26, 0.03],
  ] as const)
    disc(pen, w * x, h * y, h * r, "#e6d08f");
  block(pen, text, w * 0.38, h * 0.5, w * 0.66, h * 0.66, "#ffd166", "#8a1e6b");
};
const ice: Scene = (pen, w, h, text, salt) => {
  sweep(pen, ["#dff6ff", "#8fd6f5", "#3a8fd0"], w, h);
  for (let row = 0; row < 3; row += 1) {
    pen.fillStyle = ["#a9def5", "#6fb9e4", "#2d6fae"][row] ?? "#2d6fae";
    pen.beginPath();
    pen.moveTo(0, h);
    for (let k = 0; k <= 9; k += 1)
      pen.lineTo(
        (k / 9) * w,
        h * (0.45 + row * 0.16 + (k % 2) * 0.16 - hash(k, row, salt) * 0.14),
      );
    pen.lineTo(w, h);
    pen.fill();
  }
  block(pen, text, w / 2, h * 0.44, w * 0.86, h * 0.64, "#ffffff", "#12407a");
};
const scenes: readonly Scene[] = [sunset, pop, skyline, stripes, space, ice];

export const adOf = (
  text: string,
  salt: number,
  wide = 1_024,
  aspect = 2.5,
): CanvasTexture | null =>
  pictureOf(wide, Math.round(wide / aspect), (pen, w, h) => {
    (scenes[salt % scenes.length] ?? sunset)(pen, w, h, text, salt);
    // Whose board it is, small in the corner.
    pen.fillStyle = "rgba(0, 0, 0, 0.55)";
    pen.fillRect(w * 0.875, h * 0.9, w * 0.125, h * 0.1);
    pen.fillStyle = "#ffffff";
    pen.font = `${String(Math.round(h * 0.055))}px "Bebas Neue", sans-serif`;
    pen.fillText("NAKASATO OUTDOOR", w * 0.9375, h * 0.953, w * 0.115);
  });
