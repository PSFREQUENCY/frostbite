import type { FaceName } from "./fonts.ts";
import { fit, setLines, type Pen } from "./pen.ts";

// What every poster's printer uses: words filling a space, and a round.
export const words = (
  pen: Pen,
  text: string,
  name: FaceName,
  ink: string,
  x: number,
  y: number,
  w: number,
  h: number,
  most = 1,
): void => {
  const set = fit(pen, text, name, w, h, most);
  pen.fillStyle = ink;
  setLines(pen, set, name, x, y, (line, lx, ly) => pen.fillText(line, lx, ly));
};
export type Sheet = (pen: Pen, w: number, h: number) => void;
export const ring = (pen: Pen, x: number, y: number, r: number): void => {
  pen.beginPath();
  pen.arc(x, y, r, 0, Math.PI * 2);
};
