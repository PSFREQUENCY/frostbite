import type { Emblem, Metal } from "../page/emblems.ts";
import { boasts, cardWords, metalNames, playAt } from "../script/cards.ts";

// A badge's share card, painted on a canvas of 1,000 by 1,400: the moment it was won as the camera saw it, the badge's medallion bursting
// over the picture's corner, the fine print under the picture (`fine-print.ts`), then the badge's name, the hero's boast, how the day stood,
// and the address to play at, large, on a button. The metal says how rare it is, in colour and in words.
export const cardWide = 1_000;
export const cardHigh = 1_400;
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
const sans = "system-ui, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const picture = { h: 710, w: 880, x: 60, y: 150 } as const;

// Text fitted by measuring, never at a size only hoped for: shrunk until it fits, then wrapped onto as many lines as are allowed.
function fitted(
  pen: Pen,
  text: string,
  room: number,
  size: number,
  weight: number,
  lines: number,
): readonly string[] {
  for (let at = size; at >= 18; at -= 2) {
    pen.font = `${String(weight)} ${String(at)}px ${sans}`;
    const rows: string[] = [];
    let row = "";
    for (const word of text.split(" ")) {
      const tried = row === "" ? word : `${row} ${word}`;
      if (pen.measureText(tried).width <= room) row = tried;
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
      return rows;
  }
  return [text];
}

function medallion(
  pen: Pen,
  facts: CardFacts,
  x: number,
  y: number,
  r: number,
): void {
  const metal = metals[facts.metal];
  const disc = pen.createRadialGradient(x - r / 3, y - r / 3, r / 6, x, y, r);
  disc.addColorStop(0, metal.light);
  disc.addColorStop(0.55, metal.glow);
  disc.addColorStop(1, metal.deep);
  pen.save();
  pen.shadowColor = metal.glow;
  pen.shadowBlur = 40;
  pen.fillStyle = disc;
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
  pen.fill();
  pen.restore();
  pen.save();
  pen.translate(x - r * 0.62, y - r * 0.62);
  pen.scale((r * 1.24) / 100, (r * 1.24) / 100);
  const path = new Path2D(facts.emblem.d);
  pen.fillStyle = metal.deep;
  pen.strokeStyle = metal.deep;
  if (facts.emblem.stroke === true) {
    pen.lineWidth = 8;
    pen.lineCap = "round";
    pen.lineJoin = "round";
    pen.stroke(path);
  } else pen.fill(path, "evenodd");
  pen.restore();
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
  const metal = metals[facts.metal];
  const ground = pen.createLinearGradient(0, 0, 0, cardHigh);
  ground.addColorStop(0, "#120a2e");
  ground.addColorStop(0.6, "#0a1430");
  ground.addColorStop(1, metal.deep);
  pen.fillStyle = ground;
  pen.fillRect(0, 0, cardWide, cardHigh);
  pen.strokeStyle = metal.glow;
  pen.lineWidth = 10;
  pen.strokeRect(18, 18, cardWide - 36, cardHigh - 36);
  pen.fillStyle = metal.light;
  pen.textBaseline = "alphabetic";
  pen.font = `800 40px ${sans}`;
  pen.textAlign = "left";
  pen.fillText(cardWords.game, 60, 110);
  pen.textAlign = "right";
  pen.fillStyle = metal.glow;
  pen.fillText(
    `${metalNames[facts.metal]} · ${cardWords.town}`,
    cardWide - 60,
    110,
  );
  // The moment, cut to fill the picture, or the city's night when there is none.
  const { h, w, x, y } = picture;
  pen.save();
  pen.beginPath();
  pen.rect(x, y, w, h);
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
    const scale = Math.max(w / photo.width, h / photo.height);
    pen.drawImage(
      photo,
      x + (w - photo.width * scale) / 2,
      y + (h - photo.height * scale) / 2,
      photo.width * scale,
      photo.height * scale,
    );
  }
  pen.restore();
  medallion(pen, facts, cardWide - 200, 300, 130);
  const title = fitted(pen, facts.title, 880, 78, 900, 2);
  pen.textAlign = "center";
  pen.fillStyle = metal.light;
  title.forEach((row, index) =>
    pen.fillText(row, cardWide / 2, 1_020 + index * 80),
  );
  const line = fitted(
    pen,
    `“${boastOf(facts.title)}” ${facts.how}`,
    860,
    36,
    500,
    3,
  );
  pen.fillStyle = "#e9e4ff";
  line.forEach((row, index) =>
    pen.fillText(row, cardWide / 2, 1_020 + title.length * 80 + index * 44),
  );
  const stats = [
    [cardWords.stats.hero, facts.hero],
    [cardWords.stats.day, String(facts.day)],
    [cardWords.stats.dun, String(facts.pocket)],
    [cardWords.stats.times, `×${String(facts.times)}`],
  ] as const;
  stats.forEach(([name, value], index) => {
    const at = 160 + index * 227;
    pen.fillStyle = metal.glow;
    pen.font = `700 22px ${sans}`;
    pen.fillText(name.toUpperCase(), at, 1_250);
    pen.fillStyle = metal.light;
    pen.font = `800 34px ${sans}`;
    pen.fillText(value, at, 1_290);
  });
  pen.fillStyle = metal.glow;
  pen.beginPath();
  pen.roundRect(150, 1_312, 700, 62, 31);
  pen.fill();
  pen.fillStyle = metal.deep;
  pen.font = `800 26px ${sans}`;
  pen.fillText(
    `${cardWords.play} ${playAt.replace("https://", "")}`,
    cardWide / 2,
    1_353,
    660,
  );
  return canvas;
}
