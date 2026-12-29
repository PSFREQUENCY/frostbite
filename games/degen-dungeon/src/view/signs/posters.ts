import type { CanvasTexture } from "three";

import { pictureOf } from "./pen.ts";
import { frost, keys, moon, lanterns } from "./posters-ink.ts";
import { lost, rug, morning, room } from "./posters-paper.ts";
import type { Sheet } from "./print.ts";

// Posters and flyers, eight to a sheet, each a different printer's work: original gags for the walls and the lamp posts.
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

const sheets: readonly Sheet[] = [
  lost,
  rug,
  morning,
  room,
  frost,
  keys,
  moon,
  lanterns,
];

// All eight, four across and two down.
export const posters = (): CanvasTexture | null =>
  pictureOf(1_280, 960, (pen, w, h) =>
    sheets.forEach((sheet, index) => {
      pen.save();
      pen.translate((index % 4) * (w / 4), Math.floor(index / 4) * (h / 2));
      pen.beginPath();
      pen.rect(0, 0, w / 4, h / 2);
      pen.clip();
      sheet(pen, w / 4, h / 2);
      pen.restore();
    }),
  );
