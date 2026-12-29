import type { CanvasTexture } from "three";

import { hash } from "../hash.ts";
import { face, type FaceName } from "./fonts.ts";
import { pictureOf, type Pen } from "./pen.ts";

// The little shops' fronts on the ground floors: eight to a sheet (four across, two down), each a lettered fascia, a cloth awning, a
// window you can see the stock in, and a glazed door with its hours on it. By night only what is lit shows.
export const shopNames = [
  "LUCKY DELI",
  "MOON NAILS",
  "PHONE FIX",
  "TACO SHACK",
  "KICKS 4 U",
  "FLOWERS",
  "RECORDS",
  "BAKERY",
] as const;
interface Front {
  readonly cloth: string;
  readonly face: FaceName;
  readonly frame: string;
  readonly ink: string;
  readonly wood: string;
}
const fronts: readonly Front[] = [
  ["#c0392b", "Bungee", "#20352c", "#ffe3a6", "#24513f"],
  ["#c06a9a", "Pacifico", "#3a2440", "#ffd3ec", "#5b2f5e"],
  ["#2b6cb0", "Bebas Neue", "#1a222e", "#9fe0ff", "#1f3350"],
  ["#d9822b", "Bungee", "#3b2016", "#ffe04a", "#a8341f"],
  ["#2f8f7a", "Permanent Marker", "#17181c", "#ffffff", "#22242a"],
  ["#4f9d5d", "Pacifico", "#24382a", "#fff2f6", "#35614a"],
  ["#8a3a8f", "Bebas Neue", "#1c1424", "#ffb84a", "#33203f"],
  ["#c98a4b", "Pacifico", "#3a261a", "#fff0d6", "#6a4028"],
].map(([cloth = "", name = "", frame = "", ink = "", wood = ""]) => ({
  cloth,
  face:
    name === "Bungee" ||
    name === "Pacifico" ||
    name === "Bebas Neue" ||
    name === "Permanent Marker"
      ? name
      : "Bungee",
  frame,
  ink,
  wood,
}));
const stock = [
  "#d8402f",
  "#e8a81a",
  "#2fa58a",
  "#d8659a",
  "#3f7fd0",
  "#f0e6d2",
  "#7a4fb0",
] as const;

const across = 400;
const tall = 300;

// What is in the window, by shop: shelves of it, each thing a rounded block with a light side.
function shelves(
  pen: Pen,
  salt: number,
  w: number,
  top: number,
  h: number,
): void {
  for (let row = 0; row < 3; row += 1) {
    const foot = top + ((row + 1) * h) / 3 - 4;
    pen.fillStyle = "rgba(60, 40, 26, 0.9)";
    pen.fillRect(26, foot, w, 4);
    let x = 32;
    for (let k = 0; x < 26 + w - 14; k += 1) {
      const wide = 9 + hash(k, row, salt) * 17;
      const high = (h / 3) * (0.35 + hash(row, k, salt + 1) * 0.4);
      const ink = stock[Math.floor(hash(k, salt, row + 3) * stock.length)];
      pen.fillStyle = ink ?? "#d8402f";
      pen.beginPath();
      pen.roundRect(x, foot - high, wide, high, 3);
      pen.fill();
      pen.fillStyle = "rgba(255, 255, 255, 0.28)";
      pen.fillRect(x + 2, foot - high + 3, 2.5, high - 6);
      x += wide + 3 + hash(k, 8, salt) * 6;
    }
  }
}

function draw(pen: Pen, index: number, night: boolean): void {
  const look = fronts[index] ?? fronts[0];
  const name = shopNames[index] ?? "";
  if (look === undefined) return;
  // The surround, panelled.
  pen.fillStyle = night ? "#000000" : look.wood;
  pen.fillRect(0, 0, across, tall);
  if (!night) {
    pen.strokeStyle = "rgba(0, 0, 0, 0.35)";
    pen.lineWidth = 2;
    for (const x of [6, across - 118, across - 14])
      pen.strokeRect(x, 88, 8, tall - 96);
    pen.strokeRect(22, 252, 250, 38);
    pen.fillStyle = "rgba(255, 255, 255, 0.06)";
    pen.fillRect(22, 252, 250, 6);
  }
  // The window: lit from inside, its stock on shelves, the street's light across the glass.
  const inside = pen.createLinearGradient(0, 96, 0, 246);
  inside.addColorStop(0, "#fff0cc");
  inside.addColorStop(1, night ? "#e8a860" : "#c79a66");
  pen.fillStyle = look.frame;
  if (!night) pen.fillRect(18, 90, 258, 160);
  pen.fillStyle = inside;
  pen.fillRect(26, 98, 242, 144);
  shelves(pen, index * 7 + 3, 242, 98, 144);
  if (!night) {
    const shine = pen.createLinearGradient(26, 98, 268, 242);
    shine.addColorStop(0, "rgba(190, 220, 240, 0.55)");
    shine.addColorStop(0.35, "rgba(190, 220, 240, 0.08)");
    shine.addColorStop(0.5, "rgba(230, 245, 255, 0.35)");
    shine.addColorStop(0.6, "rgba(190, 220, 240, 0.05)");
    shine.addColorStop(1, "rgba(20, 40, 60, 0.35)");
    pen.fillStyle = shine;
    pen.fillRect(26, 98, 242, 144);
    pen.fillStyle = look.frame;
    pen.fillRect(144, 90, 6, 160);
    pen.fillStyle = look.frame;
    pen.fillRect(288, 90, 96, tall - 90);
  }
  // The door.
  pen.fillStyle = inside;
  pen.fillRect(298, 100, 76, 150);
  if (!night) {
    pen.fillStyle = "rgba(120, 160, 185, 0.45)";
    pen.fillRect(298, 100, 76, 150);
    pen.fillStyle = "#d9c48a";
    pen.fillRect(302, 176, 4, 34);
    pen.fillStyle = look.wood;
    pen.fillRect(298, 256, 76, 34);
  }
  pen.fillStyle = night ? "#ff5a4a" : "#c0201c";
  pen.fillRect(318, 118, 36, 18);
  pen.fillStyle = "#ffffff";
  pen.font = face("Bebas Neue", 16);
  pen.fillText("OPEN", 336, 128);
  // The awning, its stripes shaded into folds, with a scalloped edge.
  if (!night)
    for (let k = 0; k < 20; k += 1) {
      const x = k * 20;
      pen.fillStyle = k % 2 === 0 ? look.cloth : "#f3ece0";
      pen.beginPath();
      pen.moveTo(x, 58);
      pen.lineTo(x + 20, 58);
      pen.lineTo(x + 20, 84);
      pen.arc(x + 10, 84, 10, 0, Math.PI);
      pen.closePath();
      pen.fill();
      const fold = pen.createLinearGradient(0, 58, 0, 92);
      fold.addColorStop(0, "rgba(255, 255, 255, 0.22)");
      fold.addColorStop(0.6, "rgba(0, 0, 0, 0)");
      fold.addColorStop(1, "rgba(0, 0, 0, 0.32)");
      pen.fillStyle = fold;
      pen.fillRect(x, 58, 20, 36);
    }
  // The fascia and the name.
  if (!night) {
    const board = pen.createLinearGradient(0, 4, 0, 56);
    board.addColorStop(0, look.wood);
    board.addColorStop(1, look.frame);
    pen.fillStyle = board;
    pen.fillRect(4, 4, across - 8, 52);
    pen.strokeStyle = look.ink;
    pen.lineWidth = 2;
    pen.strokeRect(10, 9, across - 20, 42);
  }
  pen.fillStyle = look.ink;
  pen.shadowColor = night ? look.ink : "rgba(0, 0, 0, 0.6)";
  pen.shadowBlur = night ? 14 : 3;
  pen.font = face(look.face, look.face === "Bebas Neue" ? 42 : 30);
  pen.fillText(name, across / 2, 32, across - 50);
  pen.shadowBlur = 0;
}

export const shopfronts = (night: boolean): CanvasTexture | null =>
  pictureOf(across * 4, tall * 2, (pen) =>
    shopNames.forEach((_, index) => {
      pen.save();
      pen.translate((index % 4) * across, Math.floor(index / 4) * tall);
      pen.beginPath();
      pen.rect(0, 0, across, tall);
      pen.clip();
      draw(pen, index, night);
      pen.restore();
    }),
  );
