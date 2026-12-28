import { NoColorSpace, type CanvasTexture } from "three";

import { hash } from "./hash.ts";
import { canvasOf } from "./textures.ts";

// The city's printed things: posters and flyers for the walls and the lamp posts, the streets themselves, and the paper of a lantern with
// the player's message on it. Painted once on a canvas each, where the page has one (`textures.ts`).
// Posters and flyers, eight to an atlas: original gags for the walls and the lamp posts.
export const posterLines = [
  ["LOST:", "SEED PHRASE", "REWARD"],
  ["TONIGHT", "THE RUG", "PULLS"],
  ["GM", "SAY IT", "BACK"],
  ["ROOM", "FOR RENT", "2 DUN/WK"],
  ["FREE", "FROST", "!!!"],
  ["NEVER", "SHARE", "YOUR KEYS"],
  ["WEN", "MOON", "?"],
  ["LANTERNS", "AFTER", "DARK"],
] as const;
const papers = [
  "#ffd166",
  "#ff9ecf",
  "#9fd8ff",
  "#f4f8ff",
  "#ff5d5d",
  "#7be36b",
  "#c9b6ff",
  "#ff8a5b",
] as const;

export function posters(): CanvasTexture | null {
  return canvasOf(512, 384, (context) => {
    posterLines.forEach((lines, index) => {
      const x = (index % 4) * 128;
      const y = Math.floor(index / 4) * 192;
      context.fillStyle = papers[index] ?? "#ffffff";
      context.fillRect(x + 4, y + 4, 120, 184);
      context.fillStyle = "#11131c";
      context.textAlign = "center";
      context.textBaseline = "middle";
      lines.forEach((line, row) => {
        context.font = `bold ${String(row === 1 ? 26 : 20)}px sans-serif`;
        context.fillText(line, x + 64, y + 50 + row * 44, 112);
      });
      context.fillRect(x + 20, y + 168, 88, 4);
    });
  });
}

// One borough's ground (120 metres a side), painted to read as real: worn asphalt with tar seams and faded lane lines, concrete pavers
// round every lot out to a stone kerb (shadowed on the road side), and zebra crossings. `groundGrain` is the fine grain laid over it all.
// How wide the pavement round each lot is (metres), out to the kerb.
export const pavement = 3;
const lots: readonly (readonly [number, number])[] = [
  [8, 50],
  [70, 112],
];

export function streets(): CanvasTexture | null {
  const scale = 1024 / 120;
  return canvasOf(1024, 1024, (context) => {
    const m = (metres: number): number => metres * scale;
    context.fillStyle = "#3a3d43";
    context.fillRect(0, 0, 1024, 1024);
    for (let speck = 0; speck < 9_000; speck += 1) {
      const roll = hash(speck, 1, 2);
      context.fillStyle =
        roll < 0.45 ? "#45484f" : roll < 0.9 ? "#2f3237" : "#5a5d63";
      context.fillRect(
        hash(speck, 3, 4) * 1024,
        hash(speck, 5, 6) * 1024,
        2,
        2,
      );
    }
    // Tar seams where the road was patched.
    context.strokeStyle = "rgba(15, 16, 20, 0.6)";
    context.lineWidth = 2;
    for (let seam = 0; seam < 30; seam += 1) {
      context.beginPath();
      let [x, y] = [hash(seam, 7, 1) * 1024, hash(seam, 8, 1) * 1024];
      context.moveTo(x, y);
      for (let step = 0; step < 6; step += 1) {
        x += (hash(seam, step, 9) - 0.5) * 60;
        y += (hash(step, seam, 9) - 0.5) * 60;
        context.lineTo(x, y);
      }
      context.stroke();
    }
    for (const [a, b] of lots)
      for (const [c, d] of lots) {
        const [x0, z0] = [m(a - pavement), m(c - pavement)];
        const [w, h] = [m(b - a + 2 * pavement), m(d - c + 2 * pavement)];
        // The kerb's shadow on the road, the kerb stone, then the pavers.
        context.fillStyle = "rgba(0, 0, 0, 0.45)";
        context.fillRect(x0 - 3, z0 - 3, w + 6, h + 6);
        context.fillStyle = "#c9c7c0";
        context.fillRect(x0, z0, w, h);
        context.fillStyle = "#a3a29c";
        context.fillRect(x0 + 3, z0 + 3, w - 6, h - 6);
        for (let k = 0; k < (w * h) / 60; k += 1) {
          context.fillStyle =
            hash(k, a, c) < 0.5
              ? "rgba(255, 255, 255, 0.06)"
              : "rgba(0, 0, 0, 0.06)";
          context.fillRect(
            x0 + 3 + hash(k, b, d) * (w - 6),
            z0 + 3 + hash(k, d, b) * (h - 6),
            5,
            5,
          );
        }
        context.fillStyle = "rgba(0, 0, 0, 0.16)";
        for (let along = x0 + 3; along < x0 + w - 3; along += m(0.6))
          context.fillRect(along, z0 + 3, 1, h - 6);
        for (let along = z0 + 3; along < z0 + h - 3; along += m(0.6))
          context.fillRect(x0 + 3, along, w - 6, 1);
      }
    context.fillStyle = "rgba(224, 184, 74, 0.8)";
    for (let along = 0; along < 120; along += 6) {
      if (along > 46 && along < 74) continue;
      context.fillRect(m(along), m(60) - 1, m(3), 3);
      context.fillRect(m(60) - 1, m(along), 3, m(3));
    }
    // Zebra crossings beside every crossroads, kerb to kerb over the middle streets and the avenues.
    context.fillStyle = "rgba(232, 232, 226, 0.85)";
    for (const at of [8.5, 46.5, 70.5, 108.5])
      for (
        let stripe = 50 + pavement + 0.5;
        stripe < 70 - pavement;
        stripe += 2
      ) {
        context.fillRect(m(at), m(stripe), m(3), m(1));
        context.fillRect(m(stripe), m(at), m(1), m(3));
      }
    for (const at of [46.5, 70.5])
      for (const [from, to] of [
        [0, 8 - pavement],
        [112 + pavement, 120],
      ] as const)
        for (let stripe = from + 0.5; stripe < to; stripe += 2) {
          context.fillRect(m(stripe), m(at), m(1), m(3));
          context.fillRect(m(at), m(stripe), m(3), m(1));
        }
  });
}

// A hologram's price chart: a glowing frame, a grid, candles up and down along a rising line, and the price in big figures.
export function holoChart(): CanvasTexture | null {
  return canvasOf(512, 292, (context) => {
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
    context.font = "bold 40px monospace";
    context.fillText("FROST ▲ 4.20", 24, 56);
  });
}

// The fine grain of the ground, a few metres square, for its bumps: grit, small stones and cracks.
export function groundGrain(): CanvasTexture | null {
  const picture = canvasOf(256, 256, (context) => {
    context.fillStyle = "#808080";
    context.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 4_000; k += 1) {
      const grey = Math.round(80 + hash(k, 2, 7) * 100);
      context.fillStyle = `rgb(${String(grey)}, ${String(grey)}, ${String(grey)})`;
      context.fillRect(
        hash(k, 3, 7) * 256,
        hash(k, 4, 7) * 256,
        1 + hash(k, 5, 7) * 2,
        1 + hash(k, 6, 7) * 2,
      );
    }
  });
  if (picture !== null) picture.colorSpace = NoColorSpace;
  return picture;
}

// A lantern's paper, with the player's message written on it.
export function lanternPaper(message: string): CanvasTexture | null {
  return canvasOf(256, 256, (context) => {
    const glow = context.createRadialGradient(128, 128, 20, 128, 128, 160);
    glow.addColorStop(0, "#fff3c4");
    glow.addColorStop(1, "#ff9a3c");
    context.fillStyle = glow;
    context.fillRect(0, 0, 256, 256);
    context.fillStyle = "#7a2e0e";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "bold 30px sans-serif";
    const words = message.split(/\s+/u).filter((word) => word.length > 0);
    const lines: string[] = [];
    for (const word of words) {
      const last = lines.at(-1);
      if (last !== undefined && `${last} ${word}`.length <= 12)
        lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    lines.slice(0, 5).forEach((line, row, all) => {
      context.fillText(line, 128, 128 + (row - (all.length - 1) / 2) * 36, 236);
    });
  });
}

// Murals and graffiti, four across a wall: bubble letters with drips, a sunset over palms, a moon with a face asking when, and tags.
export function murals(): CanvasTexture | null {
  return canvasOf(1024, 128, (context) => {
    const sky = context.createLinearGradient(256, 0, 256, 128);
    sky.addColorStop(0, "#ff5d8f");
    sky.addColorStop(1, "#ffd166");
    context.fillStyle = "#3a3f47";
    context.fillRect(0, 0, 1024, 128);
    context.fillStyle = "#7be36b";
    context.font = "bold 70px sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.strokeStyle = "#11131c";
    context.lineWidth = 6;
    context.strokeText("WAGMI", 128, 64);
    context.fillText("WAGMI", 128, 64);
    for (let drip = 0; drip < 9; drip += 1)
      context.fillRect(40 + drip * 20, 90, 4, 10 + hash(drip, 1, 1) * 30);
    context.fillStyle = sky;
    context.fillRect(256, 0, 256, 128);
    context.fillStyle = "#11131c";
    for (const x of [300, 380, 460]) {
      context.fillRect(x, 50, 6, 78);
      context.beginPath();
      context.arc(x + 3, 50, 24, Math.PI, 0);
      context.fill();
    }
    context.fillStyle = "#1b2440";
    context.fillRect(512, 0, 256, 128);
    context.fillStyle = "#f4f8ff";
    context.beginPath();
    context.arc(600, 64, 46, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = "#1b2440";
    context.fillRect(584, 50, 8, 8);
    context.fillRect(610, 50, 8, 8);
    context.fillRect(590, 80, 24, 5);
    context.fillStyle = "#ffd166";
    context.font = "bold 44px sans-serif";
    context.fillText("WEN?", 700, 64);
    context.fillStyle = "#2a2f45";
    context.fillRect(768, 0, 256, 128);
    const tags = ["GM", "HODL", "NGMI", "ZAP", "FROST"];
    tags.forEach((tag, index) => {
      context.fillStyle =
        ["#ff3df2", "#5beac6", "#ffd166", "#ff8a5b", "#9fd8ff"][index] ??
        "#ffffff";
      context.font = `bold ${String(26 + index * 4)}px sans-serif`;
      context.fillText(tag, 800 + hash(index, 2, 2) * 190, 24 + index * 22);
    });
  });
}
