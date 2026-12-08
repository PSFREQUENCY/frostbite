import { ball, box, cone, pill, ring, tube } from "../shapes.ts";
import type { Girth } from "./extras.ts";
import type { Kit } from "./kit.ts";
import { shade, type Dress } from "./palette.ts";
import type { Style } from "./styles.ts";

// The made-over looks of the future: futuristic gear's light strips and shoulder pods, bio-tech armour's ribs, spines and glowing
// veins, and robot parts (a chrome right arm with a lit elbow, a chrome knee, a reactor on the chest).

type Side = "L" | "R";
const sides = [
  ["L", 1],
  ["R", -1],
] as const;

// Futuristic gear's light strips are always neon cyan, whatever the wrestler's colours.
const neon = "#7ff0e0";

// Lit strips and seams: the colour, glowing, with no ink line.
const lit = (colour: string) => ({ colour, ink: 0, shine: 1 }) as const;

export function techKit(
  kit: Kit,
  style: Extract<Style, "future" | "biotech" | "mech">,
  dress: Dress,
  girth: Girth,
): void {
  const { arms, legs, torso, width } = kit.frame.proportions;
  const c = girth.chest;
  const front = 0.15 * width * c;
  const chest = kit.on("chest");
  const limb = (side: Side, joint: string) => kit.on(`${joint}${side}`);
  const chrome = { colour: "#c9ced6", metal: 1 } as const;
  switch (style) {
    case "future":
      for (const [side, s] of sides) {
        limb(side, "shoulder")(box(), lit(neon), {
          at: [s * 0.058, -0.15 * arms, 0],
          size: [0.016, 0.24 * arms, 0.018],
        });
        limb(side, "elbow")(box(), lit(neon), {
          at: [s * 0.048, -0.07 * arms, 0],
          size: [0.01, 0.11 * arms, 0.012],
        });
        limb(side, "hip")(box(), lit(neon), {
          at: [s * 0.078, -0.21 * legs, 0],
          size: [0.018, 0.34 * legs, 0.02],
        });
        limb(side, "knee")(box(), lit(neon), {
          at: [s * 0.06, -0.2 * legs, 0],
          size: [0.012, 0.3 * legs, 0.014],
        });
        chest(
          ball(1),
          { colour: shade(dress.main, 0.55), metal: 0.7 },
          {
            at: [s * 0.17 * width * c, 0.12 * torso, 0],
            size: [0.065, 0.04, 0.065],
          },
        );
      }
      chest(box(), lit(neon), {
        at: [0, 0.04 * torso, front + 0.004],
        size: [0.05, 0.05, 0.012],
        turn: [0, 0, Math.PI / 4],
      });
      return;
    case "biotech":
      for (let rib = 0; rib < 4; rib += 1)
        chest(
          ball(1),
          { colour: shade(dress.main, 0.7), metal: 0.35 },
          {
            at: [0, (0.1 - rib * 0.055) * torso, front - 0.006],
            size: [0.13 * width * c * (1 - rib * 0.08), 0.022, 0.03],
          },
        );
      for (let spike = 0; spike < 4; spike += 1)
        chest(
          cone(),
          { colour: dress.accent },
          {
            at: [0, (0.12 - spike * 0.06) * torso, -0.14 * width * c],
            size: [0.02, 0.05, 0.02],
            turn: [-Math.PI / 2, 0, 0],
          },
        );
      for (const [side] of sides) {
        limb(side, "shoulder")(
          ball(1),
          { colour: shade(dress.main, 0.75), metal: 0.35 },
          { at: [0, -0.02, 0], size: [0.075, 0.06, 0.075] },
        );
        limb(side, "shoulder")(tube(), lit(dress.accent), {
          at: [0, -0.15 * arms, 0.05],
          size: [0.006, 0.24 * arms, 0.006],
        });
        limb(side, "hip")(tube(), lit(dress.accent), {
          at: [0, -0.21 * legs, 0.07],
          size: [0.007, 0.34 * legs, 0.007],
        });
      }
      return;
    case "mech":
      kit.on("shoulderR")(pill(), chrome, {
        at: [0, -0.145 * arms, 0],
        size: [0.062, 0.095 * arms, 0.062],
      });
      kit.on("elbowR")(ball(1), lit(dress.accent), {
        size: [0.042, 0.042, 0.042],
      });
      kit.on("elbowR")(pill(), chrome, {
        at: [0, -0.07 * arms, 0],
        size: [0.052, 0.05 * arms, 0.052],
      });
      kit.on("elbowR")(
        ring(),
        { colour: "#3a3f4a" },
        {
          at: [0, -0.06 * arms, 0],
          size: [0.056, 0.056, 0.4],
          turn: [Math.PI / 2, 0, 0],
        },
      );
      kit.on("kneeL")(box(), chrome, {
        at: [0, -0.1 * legs, 0.055],
        size: [0.07, 0.14, 0.03],
      });
      chest(ring(), chrome, {
        at: [0.07, 0.07 * torso, front + 0.004],
        size: [0.035, 0.035, 0.3],
      });
      chest(ball(1), lit(dress.accent), {
        at: [0.07, 0.07 * torso, front + 0.006],
        size: [0.026, 0.026, 0.012],
      });
      return;
  }
}
