import type { Character } from "./characters.ts";
import type { Figure } from "./figure.ts";
import { hump, smooth } from "./springs.ts";

// What each hero does with its body: one short function for each thing, adding its own turns to the figure in proportion to how much of it
// is wanted (`k`, 0 to 1), so that one runs into the next and nothing ever snaps. Up is y, ahead is z; a turn about the side of a thing that
// stands up is a nod, and of a thing that hangs a swing back.
export type Pose = "duck" | "hop" | "hover" | "win";

export interface Doing {
  readonly figure: Figure;
  readonly character: Character;
  // Seconds since it began, and since the hero was made.
  readonly since: number;
  readonly time: number;
}

type Player = (doing: Doing, k: number) => void;

const wings = (figure: Figure, up: number, out: number): void => {
  figure.both("wing", 0, out, up);
  figure.both("wingtip", 0, out * 0.4, up * 0.7);
};

const duck: Player = ({ character, figure }, k) => {
  figure.shift("root", 0, -0.13 * k, 0);
  figure.turn("body", 0.35 * k);
  figure.stretch("body", 1 + 0.12 * k, 1 - 0.16 * k);
  figure.turn("head", -0.12 * k);
  figure.shift("head", 0, -0.07 * k, 0);
  figure.both("ear", -0.9 * k);
  // Arms over the head.
  figure.both("arm", -1.9 * k, 0, 0.3 * k);
  figure.both("fore", -0.9 * k);
  wings(figure, -0.7 * k, 0.5 * k);
  if (character.quad) figure.turn("neck", 0.55 * k);
};

const hop: Player = ({ character, figure, since }, k) => {
  const up = smooth(since / 0.12) * (1 - smooth((since - 0.28) / 0.3));
  figure.turn("body", (0.18 - 0.4 * up) * k);
  figure.turn("head", (-0.25 * up + 0.1) * k);
  figure.both("arm", (-1.6 * up - 0.4) * k, 0, (0.7 + 0.5 * up) * k);
  wings(figure, (0.7 - 1.3 * hump(since, 0, 0.35)) * k, 0);
  if (character.quad) figure.turn("neck", -0.25 * up * k);
};

const hover: Player = ({ character, figure, since, time }, k) => {
  const beat = Math.sin(time * 26);
  figure.turn("body", 0.3 * k, 0, 0.05 * Math.sin(time * 5) * k);
  figure.turn("head", -0.3 * k);
  if (figure.has("wing.L")) {
    wings(figure, (0.25 + 0.75 * beat) * k, 0);
    figure.both("arm", -0.8 * k, 0, 0.6 * k);
    return;
  }
  // Those with no wings paddle, spin or kick for all they are worth.
  figure.both("arm", (-1.3 + 0.5 * beat) * k, 0, (0.9 + 0.35 * beat) * k);
  figure.both("ear", 0, 0, 0.5 * beat * k);
  if (character.quad)
    figure.turn("neck", (-0.2 + 0.1 * Math.sin(since * 9)) * k);
};

const win: Player = ({ character, figure, since }, k) => {
  const jump = Math.abs(Math.sin(since * 6.2));
  const side = Math.sin(since * 6.2);
  figure.shift("root", 0, 0.24 * jump * jump * k, 0);
  figure.turn("body", -0.12 * k, side * 0.25 * k, side * 0.12 * k);
  figure.turn("head", -0.18 * k, 0, -side * 0.16 * k);
  figure.both("arm", (-2.7 + 0.3 * side) * k, 0, 0.45 * k);
  figure.both("fore", -0.3 * k);
  figure.both("ear", 0, 0, 0.3 * jump * k);
  wings(figure, (0.3 + 0.8 * Math.sin(since * 20)) * k, 0);
  if (character.quad) {
    figure.turn("root", -0.35 * jump * k);
    figure.turn("neck", 0.3 * side * k);
  }
};

export const poses: Readonly<Record<Pose, Player>> = {
  duck,
  hop,
  hover,
  win,
};
