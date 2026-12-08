import { ball, box, ring, tube } from "../shapes.ts";
import type { Girth } from "./extras.ts";
import type { Kit } from "./kit.ts";
import { shade, type Dress } from "./palette.ts";
import type { Style } from "./styles.ts";

// The made-over looks with a tailor behind them: high fashion's towering collar, long coat panels, sash and gold buttons; streetwear's
// kangaroo pocket, drawstrings, cargo pockets, chunky lit sneakers and a crossbody bag; and samurai's banded chest, laced shoulder
// plates, armoured sleeves, tassets and obi.

type Side = "L" | "R";
const sides = [
  ["L", 1],
  ["R", -1],
] as const;

// Lit strips and seams: the colour, glowing, with no ink line.
const lit = (colour: string) => ({ colour, ink: 0, shine: 1 }) as const;

export function wearKit(
  kit: Kit,
  style: Extract<Style, "couture" | "street" | "samurai">,
  dress: Dress,
  girth: Girth,
): void {
  const { arms, legs, torso, width } = kit.frame.proportions;
  const c = girth.chest;
  const front = 0.15 * width * c;
  const chest = kit.on("chest");
  const limb = (side: Side, joint: string) => kit.on(`${joint}${side}`);
  switch (style) {
    case "couture":
      kit.on("neck")(
        ring(),
        { colour: dress.accent },
        {
          at: [0, -0.01, 0],
          size: [0.09 * width, 0.09 * width, 0.7],
          turn: [Math.PI / 2, 0, 0],
        },
      );
      kit.on("hem")(
        box(),
        { colour: dress.main },
        { at: [0, -0.3, -0.07 * width], size: [0.3 * width, 0.55, 0.02] },
      );
      for (const [, s] of sides)
        kit.on("hem")(
          box(),
          { colour: dress.main },
          {
            at: [s * 0.11 * width, -0.28, 0.08 * width],
            size: [0.1 * width, 0.5, 0.02],
            turn: [0, 0, s * 0.06],
          },
        );
      chest(
        box(),
        { colour: dress.second },
        {
          at: [0, 0.02 * torso, front + 0.012],
          size: [0.05, 0.36 * torso, 0.01],
          turn: [0, 0, 0.7],
        },
      );
      kit.on("shoulderL")(
        ball(1),
        { colour: dress.second },
        { at: [0, 0.02, 0], size: [0.09, 0.07, 0.09] },
      );
      for (let button = 0; button < 3; button += 1)
        chest(
          ball(1),
          { colour: "#f2c74a", metal: 1 },
          {
            at: [-0.04, (0.06 - button * 0.05) * torso, front + 0.014],
            size: [0.012, 0.012, 0.008],
          },
        );
      return;
    case "street":
      chest(
        box(),
        { colour: shade(dress.main, 0.85) },
        {
          at: [0, -0.07 * torso, front + 0.012],
          size: [0.16 * width, 0.07, 0.015],
        },
      );
      for (const [side, s] of sides) {
        chest(
          tube(),
          { colour: "#f7f3ea", ink: 0 },
          {
            at: [s * 0.03, 0.1 * torso, front + 0.012],
            size: [0.004, 0.1, 0.004],
          },
        );
        limb(side, "hip")(
          box(),
          { colour: shade(dress.second, 0.8) },
          { at: [s * 0.08, -0.24 * legs, 0], size: [0.03, 0.08, 0.07] },
        );
        limb(side, "toes")(
          box(),
          { colour: "#f7f3ea" },
          { at: [0, -0.005, 0.01], size: [0.085, 0.055, 0.17] },
        );
        limb(side, "toes")(box(), lit(dress.accent), {
          at: [0, -0.035, 0.01],
          size: [0.09, 0.018, 0.175],
        });
      }
      chest(
        box(),
        { colour: "#1d1a1c" },
        { at: [0.1, -0.06 * torso, front + 0.01], size: [0.07, 0.05, 0.03] },
      );
      return;
    case "samurai":
      for (let band = 0; band < 4; band += 1)
        chest(
          box(),
          {
            colour: band % 2 === 0 ? dress.main : shade(dress.main, 0.7),
            metal: 0.25,
          },
          {
            at: [0, (0.08 - band * 0.05) * torso, front + 0.004],
            size: [0.26 * width * c, 0.035, 0.02],
          },
        );
      for (const [side, s] of sides) {
        limb(side, "shoulder")(
          box(),
          { colour: dress.main, metal: 0.25 },
          {
            at: [s * 0.03, -0.06 * arms, 0],
            size: [0.025, 0.16 * arms, 0.13],
            turn: [0, 0, s * 0.25],
          },
        );
        for (let lace = 0; lace < 3; lace += 1)
          limb(side, "shoulder")(
            box(),
            { colour: dress.accent },
            {
              at: [s * 0.045, (-0.01 - lace * 0.05) * arms, 0],
              size: [0.006, 0.012, 0.12],
              turn: [0, 0, s * 0.25],
            },
          );
        limb(side, "elbow")(
          box(),
          { colour: shade(dress.main, 0.6), metal: 0.25 },
          { at: [0, -0.07 * arms, 0.03], size: [0.06, 0.1 * arms, 0.02] },
        );
        kit.on("hem")(
          box(),
          { colour: shade(dress.main, 0.8), metal: 0.2 },
          {
            at: [s * 0.08 * width, -0.05, 0.1 * width],
            size: [0.11 * width, 0.12, 0.02],
          },
        );
      }
      kit.on("pelvis")(
        ring(),
        { colour: dress.accent },
        {
          at: [0, 0.05 * torso, 0.01],
          size: [0.17 * width * girth.waist, 0.13 * width * girth.waist, 0.4],
          turn: [Math.PI / 2, 0, 0],
        },
      );
      return;
  }
}
