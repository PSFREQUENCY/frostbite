import { Mesh, Object3D, PlaneGeometry, type Bone } from "three";

import type { Look } from "../../roster/looks.ts";
import { ball, box, ring, tube } from "../shapes.ts";
import { emblemMaterial } from "./emblem.ts";
import type { Girth } from "./extras.ts";
import { eyeIn, lenses } from "./gear.ts";
import type { HeadPlan } from "./heads.ts";
import { at } from "./joints.ts";
import { skullSpace, type Kit } from "./kit.ts";
import type { Dress } from "./palette.ts";

// Bling: everyone gets blinged out as they level up. Five steps, each adding to the last:
//   1. gold bracelets on both wrists and a ring on the right hand;
//   2. a rope chain round the neck and gold studs in the ears;
//   3. a big medallion bearing their own emblem, and a gold watch;
//   4. a heavy link chain, rings on every finger, gold-trimmed boots, and shades if nothing else is on their face;
//   5. iced out: a diamond pendant, diamond studs and, with nothing else on their head, a crown.
// A wrestler who comes with a chain (the white-gold chain of the Permafrost Syndicate) wears their medallion from the start.
export const blingSteps = 5;

const gold = "#f2c74a";
const whiteGold = "#eef2f6";
const diamond = "#dff6ff";

const isPale = (hex: string): boolean => {
  const value = Number.parseInt(hex.slice(1), 16);
  return ((value >> 16) & 255) + ((value >> 8) & 255) + (value & 255) > 600;
};

// The emblem on the medallion's face, riding the chest.
function medallionFace(
  look: Look,
  bones: readonly Bone[],
  at3: readonly [number, number, number],
  size: number,
): Object3D | null {
  const material = emblemMaterial(look);
  const chest = bones[at("chest")];
  if (material === null || chest === undefined) return null;
  const face = new Mesh(faceShape, material);
  face.position.set(...at3);
  face.scale.setScalar(size);
  chest.add(face);
  return face;
}
const faceShape = new PlaneGeometry(1, 1);

export function blingOf(
  kit: Kit,
  plan: HeadPlan,
  look: Look,
  dress: Dress,
  girth: Girth,
  step: number,
  bones: readonly Bone[],
): Object3D[] {
  const attached: Object3D[] = [];
  const { arms, feet, hands, legs, torso, width } = kit.frame.proportions;
  const metalColour =
    isPale(dress.main) || look.extra === "chain" ? whiteGold : gold;
  const shiny = { colour: metalColour, ink: 0.35, metal: 1 };
  const c = girth.chest;
  const chest = kit.on("chest");
  const neckRing = (thick: number, y: number, tilt: number): void =>
    chest(
      ring(),
      { ...shiny, ink: 0.3 },
      {
        at: [0, y * torso, 0.025],
        size: [0.112 * width * c, 0.1 * width * c, thick],
        turn: [Math.PI / 2 + tilt, 0, 0],
      },
    );
  const medallion = (radius: number, colour: string): void => {
    const front = 0.16 * width * c + 0.006;
    chest(
      tube(),
      { colour, ink: 0.4, metal: 1 },
      {
        at: [0, 0.015 * torso, front],
        size: [radius, 0.012, radius],
        turn: [Math.PI / 2, 0, 0],
      },
    );
    chest(
      ring(),
      { colour, ink: 0.3, metal: 1 },
      { at: [0, 0.015 * torso, front + 0.004], size: [radius, radius, 0.08] },
    );
    const face = medallionFace(
      look,
      bones,
      [0, 0.015 * torso, front + 0.008],
      radius * 1.7,
    );
    if (face !== null) attached.push(face);
  };
  if (step >= 1)
    for (const side of ["L", "R"] as const)
      kit.on(`wrist${side}`)(ring(), shiny, {
        at: [0, 0.012 * hands, 0],
        size: [0.045 * hands, 0.05 * hands, 0.12],
        turn: [Math.PI / 2, 0, 0],
      });
  if (step >= 1)
    kit.on("middle1R")(ring(), shiny, {
      at: [0, -0.012 * hands, 0],
      size: [0.013 * hands, 0.013 * hands, 0.35],
      turn: [Math.PI / 2, 0, 0],
    });
  if (step >= 2 && step < 4) neckRing(0.08, 0.125, 0.5);
  if (step >= 2 && !plan.hard && plan.lips)
    for (const side of [1, -1])
      kit.on("head")(
        ball(1),
        {
          colour: step >= 5 ? diamond : metalColour,
          metal: 1,
          shine: step >= 5 ? 0.6 : 0,
        },
        {
          at: [
            side * 0.081 * kit.frame.proportions.head,
            0.05 * kit.frame.proportions.head,
            0,
          ],
          size: [0.009, 0.009, 0.009],
        },
      );
  if (step >= 3 || look.extra === "chain") {
    neckRing(0.12, 0.12, 0.6);
    medallion(0.045, metalColour);
  }
  if (step >= 3) {
    kit.on("forearmL")(
      box(),
      { colour: metalColour, ink: 0.4, metal: 1 },
      { at: [0, -0.11 * arms, 0], size: [0.07 * width, 0.03, 0.07 * width] },
    );
    kit.on("forearmL")(
      tube(),
      { colour: "#18324a", ink: 0, shine: 0.3 },
      {
        at: [0, -0.11 * arms, 0.036 * width],
        size: [0.016, 0.004, 0.016],
        turn: [Math.PI / 2, 0, 0],
      },
    );
  }
  if (step >= 4) {
    // A heavy link chain: links round the neck, each turned across the last.
    for (let link = 0; link < 22; link += 1) {
      const a = (link / 22) * Math.PI * 2;
      const x = Math.sin(a) * 0.118 * width * c;
      const z = Math.cos(a) * 0.105 * width * c + 0.025;
      const y = (0.13 - Math.max(0, Math.cos(a)) * 0.09) * torso;
      chest(
        ring(),
        { ...shiny, ink: 0 },
        {
          at: [x, y, z],
          size: [0.014, 0.01, 0.3],
          turn: [link % 2 === 0 ? 0 : Math.PI / 2, a, 0],
        },
      );
    }
    for (const side of ["L", "R"] as const)
      for (const finger of ["index1", "ring1"])
        kit.on(`${finger}${side}`)(ring(), shiny, {
          at: [0, -0.012 * hands, 0],
          size: [0.012 * hands, 0.012 * hands, 0.35],
          turn: [Math.PI / 2, 0, 0],
        });
    for (const side of ["L", "R"] as const)
      kit.on(`knee${side}`)(ring(), shiny, {
        at: [0, -0.2 * legs, -0.005],
        size: [0.052 * feet, 0.056 * feet, 0.18],
        turn: [Math.PI / 2, 0, 0],
      });
    if (look.gear === "none" && !plan.hard)
      lenses(
        kit.on(
          "head",
          skullSpace(kit.frame, plan.crown.centre, plan.crown.radii),
        ),
        eyeIn(plan),
        "shades",
        metalColour,
      );
  }
  if (step >= 5) {
    chest(
      ball(1),
      { colour: diamond, ink: 0.3, metal: 1, shine: 0.7 },
      {
        at: [0, -0.035 * torso, 0.16 * width * c + 0.02],
        size: [0.03, 0.04, 0.018],
      },
    );
    if (look.gear === "none" && look.hair !== "afro" && !plan.hard) {
      const head = kit.on(
        "head",
        skullSpace(kit.frame, plan.crown.centre, plan.crown.radii),
      );
      head(
        tube(),
        { colour: gold, metal: 1 },
        { at: [0, 1.02, -0.04], size: [0.74, 0.3, 0.74] },
      );
      for (let point = 0; point < 7; point += 1) {
        const a = (point / 7) * Math.PI * 2;
        head(
          ball(1),
          {
            colour: point % 2 === 0 ? "#e8304a" : diamond,
            metal: 1,
            shine: 0.5,
          },
          {
            at: [Math.sin(a) * 0.75, 1.32, Math.cos(a) * 0.75 - 0.04],
            size: [0.09, 0.09, 0.09],
          },
        );
      }
    }
  }
  return attached;
}
