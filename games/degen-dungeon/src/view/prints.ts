import type { CanvasTexture } from "three";

import { hash } from "./hash.ts";
import { face } from "./signs/fonts.ts";
import { fit, pictureOf, setLines, type Pen } from "./signs/pen.ts";

// The city's printed things: a hologram's chart, the walls' murals, and the paper of a lantern with
// the player's message on it. Painted once on a canvas each, where the page has one (`textures.ts`).
// A hologram's price chart: a glowing frame, a grid, candles up and down along a rising line, and the price in big figures.
export function holoChart(): CanvasTexture | null {
  return pictureOf(512, 292, (context) => {
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.fillStyle = "#000000";
    context.fillRect(0, 0, 512, 292);
    context.strokeStyle = "#5beac6";
    context.lineWidth = 4;
    context.strokeRect(4, 4, 504, 284);
    context.fillStyle = "rgba(91, 234, 198, 0.18)";
    for (let k = 1; k < 8; k += 1) context.fillRect(k * 64, 8, 1, 276);
    for (let k = 1; k < 5; k += 1) context.fillRect(8, k * 58, 496, 1);
    let price = 200;
    for (let k = 0; k < 30; k += 1) {
      const move = (hash(k, 4, 2) - 0.42) * 30;
      const up = move > 0;
      context.fillStyle = up ? "#39e27d" : "#ff4d5e";
      context.fillRect(
        20 + k * 15,
        Math.min(price, price - move),
        9,
        Math.max(3, Math.abs(move)),
      );
      context.fillRect(
        24 + k * 15,
        Math.min(price, price - move) - 8,
        1,
        Math.abs(move) + 16,
      );
      price -= move;
    }
    context.fillStyle = "#e8fff8";
    context.font = face("Bebas Neue", 52);
    context.fillText("FROST  +4.20", 24, 62);
  });
}

// The player's message in brushed ink, for a lantern's paper: the ink alone, the paper is the lantern's own.
export function lanternPaper(message: string): CanvasTexture | null {
  return pictureOf(512, 384, (pen, wide, high) => {
    pen.clearRect(0, 0, wide, high);
    pen.fillStyle = "#3a0f04";
    const words = fit(
      pen,
      message,
      "Permanent Marker",
      wide * 0.74,
      high * 0.6,
      4,
    );
    setLines(
      pen,
      words,
      "Permanent Marker",
      wide / 2,
      high * 0.46,
      (line, x, y) => pen.fillText(line, x, y),
    );
  });
}

// A wall somebody has painted, eight times as long as it is high: a rolled ground with the bricks showing through, sprayed clouds of colour,
// WAGMI in fat letters with a shine and drips, a sunset over palms, a moon that asks when, and everybody's tags.
const paints = ["#ff3d8b", "#ffb000", "#16c7b7", "#7a4dff", "#ff6a2a"] as const;
function spray(
  pen: Pen,
  x: number,
  y: number,
  r: number,
  colour: string,
): void {
  const cloud = pen.createRadialGradient(x, y, 0, x, y, r);
  cloud.addColorStop(0, colour);
  cloud.addColorStop(1, `${colour.slice(0, 7)}00`);
  pen.fillStyle = cloud;
  pen.fillRect(x - r, y - r, r * 2, r * 2);
}
function piece(
  pen: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  top: string,
  foot: string,
): void {
  pen.save();
  pen.translate(x, y);
  pen.transform(1, -0.05, -0.1, 1, 0, 0);
  pen.font = face("Bungee", size);
  pen.lineJoin = "round";
  // A block of shade behind, an outline, a line of light round that, and the fill running from one colour to another.
  for (let off = 14; off > 0; off -= 1) {
    pen.strokeStyle = "#1a0f33";
    pen.lineWidth = size * 0.16;
    pen.strokeText(text, off, off);
  }
  for (const [colour, wide] of [
    ["#ffffff", 0.24],
    ["#1a0f33", 0.16],
  ] as const) {
    pen.strokeStyle = colour;
    pen.lineWidth = size * wide;
    pen.strokeText(text, 0, 0);
  }
  const fill = pen.createLinearGradient(0, -size * 0.4, 0, size * 0.4);
  fill.addColorStop(0, top);
  fill.addColorStop(1, foot);
  pen.fillStyle = fill;
  pen.fillText(text, 0, 0);
  pen.restore();
  pen.fillStyle = foot;
  for (let k = 0; k < 9; k += 1)
    pen.fillRect(
      x + (hash(k, 3, text.length) - 0.5) * size * text.length * 0.62,
      y + size * 0.3,
      3 + hash(k, 5, 2) * 3,
      size * (0.12 + hash(k, 7, 3) * 0.38),
    );
}
function palm(pen: Pen, x: number, foot: number, tall: number): void {
  pen.strokeStyle = "#1d0b2e";
  pen.lineCap = "round";
  pen.lineWidth = 7;
  pen.beginPath();
  pen.moveTo(x, foot);
  pen.quadraticCurveTo(x + 6, foot - tall * 0.6, x + 18, foot - tall);
  pen.stroke();
  pen.lineWidth = 5;
  for (let k = 0; k < 8; k += 1) {
    const way = (k / 8) * Math.PI * 2;
    const [dx, dy] = [Math.cos(way) * 46, Math.sin(way) * 20];
    pen.beginPath();
    pen.moveTo(x + 18, foot - tall);
    pen.quadraticCurveTo(
      x + 18 + dx * 0.7,
      foot - tall + dy - 22,
      x + 18 + dx,
      foot - tall + dy + 14,
    );
    pen.stroke();
  }
}
export function murals(): CanvasTexture | null {
  return pictureOf(2_048, 256, (pen, wide, high) => {
    pen.fillStyle = "#2f3240";
    pen.fillRect(0, 0, wide, high);
    for (let row = 0; row < 16; row += 1)
      for (let k = 0; k < 66; k += 1) {
        pen.fillStyle = `rgb(${hash(k, row, 5) > 0.5 ? "255 255 255" : "0 0 0"} / ${(hash(k, row, 9) * 0.07).toFixed(3)})`;
        pen.fillRect(k * 32 - (row % 2) * 16, row * 16, 30, 14);
      }
    for (let k = 0; k < 26; k += 1)
      spray(
        pen,
        hash(k, 1, 6) * wide,
        hash(k, 2, 6) * high,
        70 + hash(k, 3, 6) * 110,
        `${paints[k % paints.length] ?? "#ff3d8b"}88`,
      );
    piece(pen, "WAGMI", 300, 130, 124, "#fff36b", "#ff3d8b");
    // The sunset, in a rolled panel of its own.
    const sky = pen.createLinearGradient(0, 14, 0, high - 14);
    for (const [at, colour] of [
      [0, "#3b1a78"],
      [0.45, "#ff4f8a"],
      [0.72, "#ffb347"],
      [0.73, "#1b4f8f"],
      [1, "#0c2a5a"],
    ] as const)
      sky.addColorStop(at, colour);
    pen.save();
    pen.beginPath();
    pen.roundRect(620, 14, 420, high - 28, 18);
    pen.clip();
    pen.fillStyle = sky;
    pen.fillRect(620, 14, 420, high - 28);
    pen.fillStyle = "#ffe27a";
    pen.beginPath();
    pen.arc(830, 176, 58, Math.PI, 0);
    pen.fill();
    pen.fillStyle = "#ffe27aaa";
    for (let k = 0; k < 6; k += 1)
      pen.fillRect(830 - 56 + k * 7, 186 + k * 9, 112 - k * 14, 4);
    palm(pen, 672, 244, 150);
    palm(pen, 720, 244, 104);
    palm(pen, 960, 244, 134);
    pen.restore();
    // The moon, cratered, with one eyebrow up.
    spray(pen, 1_210, 128, 150, "#fff4c2");
    const moon = pen.createRadialGradient(1_180, 96, 10, 1_210, 128, 96);
    moon.addColorStop(0, "#fffbe6");
    moon.addColorStop(1, "#d9c78a");
    pen.fillStyle = moon;
    pen.beginPath();
    pen.arc(1_210, 128, 92, 0, Math.PI * 2);
    pen.fill();
    pen.fillStyle = "#b9a66c";
    for (const [x, y, r] of [
      [1_160, 90, 14],
      [1_262, 168, 18],
      [1_250, 74, 9],
      [1_168, 182, 10],
    ] as const) {
      pen.beginPath();
      pen.arc(x, y, r, 0, Math.PI * 2);
      pen.fill();
    }
    pen.strokeStyle = "#241433";
    pen.lineWidth = 7;
    pen.beginPath();
    pen.arc(1_186, 122, 11, Math.PI, 0);
    pen.moveTo(1_250, 122);
    pen.arc(1_239, 122, 11, 0, Math.PI, true);
    pen.moveTo(1_222, 96);
    pen.lineTo(1_256, 88);
    pen.moveTo(1_190, 160);
    pen.quadraticCurveTo(1_214, 176, 1_238, 156);
    pen.stroke();
    piece(pen, "WEN?", 1_490, 134, 104, "#7dffe6", "#7a4dff");
    ["GM", "HODL", "NGMI", "ZAP", "FROST", "NAKASATO", "SER"].forEach(
      (tag, k) => {
        pen.save();
        pen.translate(1_720 + hash(k, 2, 2) * 250, 34 + k * 32);
        pen.rotate((hash(k, 8, 1) - 0.5) * 0.4);
        pen.fillStyle = paints[k % paints.length] ?? "#ffffff";
        pen.font = face("Permanent Marker", 40 + hash(k, 4, 4) * 18);
        pen.fillText(tag, 0, 0);
        pen.restore();
      },
    );
  });
}
