import { CanvasTexture, SRGBColorSpace } from "three";

import { face, lettered, type FaceName } from "./fonts.ts";

// What every sign painter uses: a picture that is painted again when the sign faces are ready, words broken into lines and sized to fill a
// space, neon tubes, and halftone dots.
export type Pen = CanvasRenderingContext2D;

export function pictureOf(
  width: number,
  height: number,
  paint: (pen: Pen, width: number, height: number) => void,
): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const pen = canvas.getContext("2d");
  if (pen === null) return null;
  const picture = new CanvasTexture(canvas);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 4;
  lettered(() => {
    pen.save();
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    paint(pen, width, height);
    pen.restore();
    picture.needsUpdate = true;
  });
  return picture;
}

export interface Set {
  readonly lines: readonly string[];
  readonly size: number;
}
// The words in as many lines as make them biggest in a space (up to `most`).
export function fit(
  pen: Pen,
  text: string,
  name: FaceName,
  width: number,
  height: number,
  most = 3,
  leading = 1.06,
): Set {
  const words = text.split(" ");
  let best: Set = { lines: [text], size: 1 };
  for (let count = 1; count <= Math.min(most, words.length); count += 1) {
    // As even as it goes: a line is closed once it has its share of the letters.
    const share = text.length / count;
    const lines: string[] = [];
    for (const word of words) {
      const last = lines.at(-1);
      const open =
        last !== undefined &&
        (last.length + word.length / 2 < share || lines.length === count);
      if (open) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    pen.font = face(name, 100);
    const widest = Math.max(
      1,
      ...lines.map((line) => pen.measureText(line).width),
    );
    const size = Math.min(
      (width / widest) * 100,
      height / (lines.length * leading),
    );
    if (size > best.size) best = { lines, size };
  }
  return best;
}
// Lines of words about a point, each drawn by `each`.
export function setLines(
  pen: Pen,
  { lines, size }: Set,
  name: FaceName,
  x: number,
  y: number,
  each: (line: string, x: number, y: number) => void,
  leading = 1.06,
): void {
  pen.font = face(name, size);
  lines.forEach((line, row) =>
    each(line, x, y + (row - (lines.length - 1) / 2) * size * leading),
  );
}

// A neon tube along whatever `draw` strokes: a wide soft light, the colour, and a white-hot heart.
export function tube(
  pen: Pen,
  colour: string,
  thick: number,
  draw: () => void,
): void {
  pen.lineJoin = "round";
  pen.lineCap = "round";
  for (const [width, ink, blur] of [
    [thick * 1.6, colour, thick * 7],
    [thick, colour, thick * 2.5],
    [thick * 0.42, "#fffdf6", 0],
  ] as const) {
    pen.lineWidth = width;
    pen.strokeStyle = ink;
    pen.shadowColor = colour;
    pen.shadowBlur = blur;
    draw();
  }
  pen.shadowBlur = 0;
}
// Words in glowing glass.
export function neonWords(
  pen: Pen,
  words: Set,
  name: FaceName,
  colour: string,
  x: number,
  y: number,
): void {
  for (const [ink, blur, spread] of [
    [colour, words.size * 0.55, 0.09],
    [colour, words.size * 0.18, 0.05],
    ["#fffdf6", words.size * 0.05, 0],
  ] as const) {
    pen.shadowColor = colour;
    pen.shadowBlur = blur;
    pen.fillStyle = ink;
    pen.strokeStyle = colour;
    pen.lineJoin = "round";
    pen.lineWidth = words.size * spread;
    setLines(pen, words, name, x, y, (line, lx, ly) => {
      if (spread > 0) pen.strokeText(line, lx, ly);
      pen.fillText(line, lx, ly);
    });
  }
  pen.shadowBlur = 0;
}

// Rows of dots, growing down the picture, as cheap colour printing has them.
export function dots(
  pen: Pen,
  colour: string,
  width: number,
  height: number,
  step: number,
): void {
  pen.fillStyle = colour;
  for (let row = 0; row * step < height + step; row += 1)
    for (let column = 0; column * step < width + step; column += 1) {
      const r = step * 0.5 * Math.min(1, (row * step) / height + 0.05);
      pen.beginPath();
      pen.arc(
        column * step + (row % 2) * step * 0.5,
        row * step * 0.87,
        r,
        0,
        Math.PI * 2,
      );
      pen.fill();
    }
}
export function sweep(
  pen: Pen,
  stops: readonly string[],
  width: number,
  height: number,
  down = true,
): void {
  const wash = pen.createLinearGradient(
    0,
    0,
    down ? 0 : width,
    down ? height : 0,
  );
  stops.forEach((stop, index) =>
    wash.addColorStop(index / Math.max(1, stops.length - 1), stop),
  );
  pen.fillStyle = wash;
  pen.fillRect(0, 0, width, height);
}
