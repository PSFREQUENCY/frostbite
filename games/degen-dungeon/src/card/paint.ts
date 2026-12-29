import type { Emblem, Metal } from "../page/emblems.ts";
import { face, lettered, type FaceName } from "../view/signs/fonts.ts";
import {
  band,
  frame,
  medallion,
  metals,
  polished,
  stock,
  type Pen,
} from "./foil.ts";
import { boasts, cardWords, metalNames, playAt } from "../script/cards.ts";

// A badge's share card, painted on a canvas of 1,000 by 1,400 (`foil.ts` is what it is made of): the badge's medallion as a crest at the
// top, the moment it was won as the camera saw it, the fine print under that (`fine-print.ts`), then the badge's name in metal, the hero's
// boast in their own hand, how the day stood, and the address to play at. The metal says how rare it is, in colour and in words.
export const cardWide = 1_000;
export const cardHigh = 1_400;
export { metals, type Pen } from "./foil.ts";
export interface CardFacts {
  readonly day: number;
  readonly emblem: Emblem;
  readonly hero: string;
  readonly how: string;
  readonly metal: Metal;
  readonly pocket: number;
  readonly times: number;
  readonly title: string;
}
export const boastOf = (title: string): string =>
  boasts[
    [...title].reduce((sum, letter) => sum + (letter.codePointAt(0) ?? 0), 0) %
      boasts.length
  ] ?? boasts[0];
const plain = "system-ui, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const picture = { h: 684, w: 872, x: 64, y: 176 } as const;
const middle = cardWide / 2;

// Text fitted by measuring, never at a size only hoped for: shrunk until it fits, then wrapped onto as many lines as are allowed. Leaves
// the pen in the size it settled on.
function fitted(
  pen: Pen,
  text: string,
  room: number,
  size: number,
  font: FaceName | null,
  lines: number,
): { readonly rows: readonly string[]; readonly size: number } {
  for (let at = size; at >= 16; at -= 2) {
    pen.font = font === null ? `600 ${String(at)}px ${plain}` : face(font, at);
    const rows: string[] = [];
    let row = "";
    for (const word of text.split(" ")) {
      const tried = row === "" ? word : `${row} ${word}`;
      if (row === "" || pen.measureText(tried).width <= room) row = tried;
      else {
        rows.push(row);
        row = word;
      }
    }
    rows.push(row);
    if (
      rows.length <= lines &&
      rows.every((each) => pen.measureText(each).width <= room)
    )
      return { rows, size: at };
  }
  return { rows: [text], size: 16 };
}

// The moment, cut to fill the picture (or the city's night when there is none), darkened at its edges and lit from above.
function moment(pen: Pen, photo: CanvasImageSource | null): void {
  const { h, w, x, y } = picture;
  pen.save();
  pen.beginPath();
  pen.roundRect(x, y, w, h, 26);
  pen.clip();
  const night = pen.createLinearGradient(0, y, 0, y + h);
  night.addColorStop(0, "#2a1a6a");
  night.addColorStop(1, "#ff5d9e");
  pen.fillStyle = night;
  pen.fillRect(x, y, w, h);
  if (
    photo instanceof HTMLCanvasElement &&
    photo.width > 0 &&
    photo.height > 0
  ) {
    const scale = Math.max(w / photo.width, h / photo.height) * 1.06;
    pen.drawImage(
      photo,
      x + (w - photo.width * scale) / 2,
      y + (h - photo.height * scale) * 0.6,
      photo.width * scale,
      photo.height * scale,
    );
  }
  const edge = pen.createRadialGradient(
    middle,
    y + h * 0.52,
    h * 0.36,
    middle,
    y + h * 0.52,
    w * 0.74,
  );
  edge.addColorStop(0, "rgb(8 4 30 / 0)");
  edge.addColorStop(1, "rgb(8 4 30 / 0.82)");
  pen.fillStyle = edge;
  pen.fillRect(x, y, w, h);
  const glint = pen.createLinearGradient(x, y, x + w * 0.7, y + h);
  glint.addColorStop(0, "rgb(255 255 255 / 0.2)");
  glint.addColorStop(0.28, "rgb(255 255 255 / 0.03)");
  glint.addColorStop(0.29, "rgb(255 255 255 / 0)");
  pen.fillStyle = glint;
  pen.fillRect(x, y, w, h);
  pen.restore();
}

function words(pen: Pen, facts: CardFacts): void {
  const metal = metals[facts.metal];
  pen.textBaseline = "alphabetic";
  pen.textAlign = "center";
  // Either side of the crest: the game, and the metal and the town.
  for (const [text, at, colour] of [
    [cardWords.game, 236, metal.light],
    [`${metalNames[facts.metal]} · ${cardWords.town}`, 764, metal.glow],
  ] as const) {
    fitted(pen, text, 300, 34, "Bungee", 1);
    pen.fillStyle = colour;
    pen.fillText(text, at, 118);
  }
  const name = facts.title.toUpperCase();
  const whole = fitted(pen, name, 850, 84, "Bungee", 1);
  const title =
    whole.size >= 58 ? whole : fitted(pen, name, 850, 62, "Bungee", 2);
  const top = title.rows.length === 1 ? 1_016 : 978;
  pen.lineJoin = "round";
  title.rows.forEach((row, index) => {
    const y = top + index * title.size * 1.02;
    pen.lineWidth = 14;
    pen.strokeStyle = "#0a0722";
    pen.strokeText(row, middle, y + 4);
    pen.fillStyle = polished(
      pen,
      facts.metal,
      middle,
      y - title.size,
      middle + 90,
      y + 10,
    );
    pen.fillText(row, middle, y);
  });
  const under = top + (title.rows.length - 1) * title.size * 1.02;
  const boast = fitted(
    pen,
    `“${boastOf(facts.title)}”`,
    820,
    42,
    "Permanent Marker",
    1,
  );
  pen.fillStyle = "#ffffff";
  boast.rows.forEach((row) => pen.fillText(row, middle, under + 62));
  const how = fitted(pen, facts.how, 820, 28, null, 2);
  pen.fillStyle = "#cfc8f2";
  how.rows.forEach((row, index) =>
    pen.fillText(row, middle, under + 106 + index * (how.size + 6)),
  );
}

function standing(pen: Pen, facts: CardFacts): void {
  const metal = metals[facts.metal];
  const stats = [
    [cardWords.stats.hero, facts.hero],
    [cardWords.stats.day, String(facts.day)],
    [cardWords.stats.dun, String(facts.pocket)],
    [cardWords.stats.times, `×${String(facts.times)}`],
  ] as const;
  const [wide, gap, y] = [206, 16, 1_188];
  stats.forEach(([name, value], index) => {
    const x = middle - (wide * 4 + gap * 3) / 2 + index * (wide + gap);
    pen.fillStyle = "rgb(6 4 26 / 0.72)";
    pen.beginPath();
    pen.roundRect(x, y, wide, 92, 18);
    pen.fill();
    pen.strokeStyle = metal.glow;
    pen.lineWidth = 2;
    pen.stroke();
    pen.fillStyle = metal.glow;
    pen.font = `700 19px ${plain}`;
    pen.fillText(name.toUpperCase(), x + wide / 2, y + 30);
    fitted(pen, value, wide - 24, 36, "Bungee", 1);
    pen.fillStyle = metal.light;
    pen.fillText(value, x + wide / 2, y + 73);
  });
  pen.fillStyle = polished(pen, facts.metal, 120, 1_296, 880, 1_350);
  pen.beginPath();
  pen.roundRect(120, 1_296, 760, 52, 26);
  pen.fill();
  pen.fillStyle = "rgb(255 255 255 / 0.45)";
  pen.beginPath();
  pen.roundRect(120, 1_296, 760, 52, 26);
  pen.fill();
  pen.fillStyle = "#150a2e";
  pen.font = `800 25px ${plain}`;
  pen.fillText(
    `${cardWords.play} ${playAt.replace("https://", "")}`,
    middle,
    1_331,
    720,
  );
}

export function paintCard(
  canvas: HTMLCanvasElement,
  facts: CardFacts,
  photo: CanvasImageSource | null,
): HTMLCanvasElement {
  canvas.width = cardWide;
  canvas.height = cardHigh;
  const pen = canvas.getContext("2d");
  if (pen === null) return canvas;
  // Painted again if the faces it is lettered in come later than it does.
  lettered(() => {
    pen.save();
    pen.clearRect(0, 0, cardWide, cardHigh);
    pen.beginPath();
    pen.roundRect(4, 4, cardWide - 8, cardHigh - 8, 58);
    pen.clip();
    stock(pen, facts.metal, cardWide, cardHigh);
    moment(pen, photo);
    const { h, w, x, y } = picture;
    band(pen, facts.metal, [x - 5, y - 5, w + 10, h + 10], 12, 30);
    frame(pen, facts.metal, cardWide, cardHigh);
    words(pen, facts);
    standing(pen, facts);
    medallion(pen, facts.metal, facts.emblem, [middle, 142], 104);
    pen.restore();
  });
  return canvas;
}
