import type { PersonId } from "../town.ts";

// How each head of falling hair is cut and combed (`flowing.ts` grows it). Lengths and widths are in half the space between the eyes, like
// the rest of a head.
export interface Style {
  // Which way it is combed on top: out to the sides, back (above 0) or forward, and up off the head.
  readonly comb: readonly [side: number, back: number];
  readonly dye: readonly [root: string, tip: string];
  // How long a fringe is, over the forehead (0 for none).
  readonly fringe: number;
  readonly grey: number;
  readonly lift: number;
  readonly long: number;
  // Where it is parted (to the left of the middle).
  readonly part: number;
  readonly wave: number;
}
const style = (
  long: number,
  comb: Style["comb"],
  dye: Style["dye"],
  more: Partial<Style> = {},
): Style => ({
  comb,
  dye,
  fringe: 0,
  grey: 0,
  lift: 0.06,
  long,
  part: 0,
  wave: 0,
  ...more,
});
export type Falling = Exclude<PersonId, "ama" | "dayo" | "kojo" | "rosa">;
export const styles: Readonly<Record<Falling, Style>> = {
  // Thick and short, parted at the side.
  arjun: style(2.5, [0.9, 0.35], ["#0d0806", "#2a1a12"], {
    lift: 0.16,
    part: 1.1,
  }),
  // Short auburn, going grey.
  conor: style(2.3, [0.7, 0.5], ["#4a2616", "#a5673f"], {
    grey: 0.3,
    lift: 0.12,
    part: -1,
    wave: 0.08,
  }),
  // Fair, to her shoulders, with a bend in it.
  freya: style(6.4, [0.9, 0.3], ["#7a5428", "#e2c078"], {
    part: 0.8,
    wave: 0.16,
  }),
  // Thick, pushed forward and every way at once.
  kenji: style(2.8, [0.45, -0.75], ["#080606", "#241a18"], {
    lift: 0.26,
    wave: 0.05,
  }),
  // Long dark waves.
  lucia: style(8.6, [0.9, 0.35], ["#140b07", "#5c3420"], {
    lift: 0.14,
    part: -0.6,
    wave: 0.34,
  }),
  // Swept back from the forehead.
  mateo: style(3.3, [0.3, 1.1], ["#150c08", "#4a2c1b"], {
    lift: 0.2,
    wave: 0.1,
  }),
  // Straight, cut to the jaw, with a fringe.
  mei: style(5, [0.9, 0.12], ["#070506", "#1f1717"], { fringe: 2.5 }),
  // Long, black and nearly straight.
  priya: style(9.2, [0.95, 0.35], ["#080505", "#2c1a14"], { wave: 0.07 }),
};
