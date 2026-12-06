import { CylinderGeometry } from "three";

import type { Look } from "../../roster/looks.ts";
import { ball, box, cone, pill, ring, tube } from "../shapes.ts";
import type { Kit, Put } from "./kit.ts";
import { jointSpace } from "./kit.ts";
import type { Build, Dress } from "./palette.ts";
import { shade } from "./palette.ts";

// What a wrestler wears and carries besides their top and trunks: the waistband and the wrist tape, a jacket's collar or a suit's tie,
// a hood, armour's pauldrons, a cape, a tail, wings, a scarf; and the things they bring to the ring (a foam mallet, a briefcase, a
// guitar, a skateboard...), which ride their right hand and are only shown on the way to the ring and when they celebrate.

// How far the body's surface stands out at the chest and the waist for this build, as a scale on a medium wrestler's.
export interface Girth {
  readonly chest: number;
  readonly waist: number;
}

export function girthOf(build: Build): Girth {
  const [broad, feminine, muscle, belly] = build.influences;
  return {
    chest: 1 + 0.14 * broad + 0.1 * muscle + 0.1 * belly - 0.03 * feminine,
    waist: 1 + 0.12 * broad + 0.3 * belly + 0.04 * muscle,
  };
}

const capeShape = new CylinderGeometry(0.95, 1.35, 1, 14, 1, true, Math.PI - 1.1, 2.2);

// The details of a top: a collar, a tie, lapels, a hood down the back, pauldrons, a gi's belt, a vest's open front.
export function topOf(kit: Kit, look: Look, dress: Dress, girth: Girth): void {
  const { torso, width } = kit.frame.proportions;
  const chest = kit.on("chest");
  const c = girth.chest;
  const front = 0.15 * width * c;
  switch (look.top) {
    case "jacket":
    case "trench":
    case "tracksuit":
      chest(ring(), { colour: shade(dress.main, 0.8) }, { at: [0, 0.135 * torso, 0], size: [0.1 * width * c, 0.09 * width * c, 0.25], turn: [Math.PI / 2 + 0.3, 0, 0] });
      if (look.top === "tracksuit")
        for (const side of ["L", "R"] as const)
          kit.on(`shoulder${side}`)(tube(), { colour: dress.accent }, { at: [0, -0.15, 0.058 * width], size: [0.012, 0.28, 0.006] });
      return;
    case "suit":
      chest(box(), { colour: "#f7f3ea" }, { at: [0, 0.07 * torso, front - 0.01], size: [0.09 * width, 0.12, 0.02] });
      chest(box(), { colour: dress.accent }, { at: [0, 0.02 * torso, front + 0.004], size: [0.032, 0.17, 0.016] });
      return;
    case "hoodie":
      chest(ball(1), { colour: dress.main }, { at: [0, 0.13 * torso, -0.11 * width * c], size: [0.12 * width, 0.07, 0.07] });
      return;
    case "armor":
      for (const side of [1, -1]) {
        chest(ball(1), { colour: dress.main, metal: 0.6 }, { at: [side * 0.18 * width * c, 0.11 * torso, -0.005], size: [0.085 * width, 0.05, 0.085 * width], turn: [0, 0, -side * 0.35] });
        chest(ball(1), { colour: dress.accent, metal: 0.8 }, { at: [side * 0.07, 0.02 * torso, front], size: [0.022, 0.022, 0.01] });
      }
      return;
    case "gi":
    case "robe":
      kit.on("pelvis")(tube(), { colour: look.top === "gi" ? dress.second : dress.accent }, { at: [0, 0.07 * torso, 0.008], size: [0.17 * width * girth.waist, 0.035, 0.125 * width * girth.waist] });
      if (look.top === "robe") kit.on("hem")(capeShape, { colour: dress.main }, { at: [0, -0.2, 0.0], size: [0.17 * width * girth.waist, 0.46, 0.13 * width * girth.waist], turn: [0, Math.PI, 0] });
      return;
    case "apron":
      chest(box(), { colour: shade(dress.main, 0.85) }, { at: [0, -0.06 * torso, front - 0.005], size: [0.2 * width * c, 0.34, 0.012] });
      return;
    case "vest":
      chest(box(), { colour: shade(dress.main, 0.7) }, { at: [0, -0.02 * torso, front + 0.002], size: [0.012, 0.24, 0.008] });
      return;
    default:
      return;
  }
}

// Things that are worn: a cape, a tail, wings, a scarf, a championship-style belt, a padlock or key on a chain, gloves' cuffs.
export function wornOf(kit: Kit, look: Look, dress: Dress, girth: Girth): void {
  const { torso, width, hands } = kit.frame.proportions;
  const c = girth.chest;
  const gold = "#f2c74a";
  switch (look.extra) {
    case "cape":
      return kit.on("cape")(capeShape, { colour: dress.second }, { at: [0, -0.42, -0.02], size: [0.2 * width * c, 0.95, 0.16 * width * c], turn: [0, 0, 0] });
    case "tail":
      kit.on("pelvis")(pill(), { colour: dress.skin, soft: 1 }, { at: [0, -0.02, -0.17 * width * girth.waist], size: [0.04, 0.16, 0.04], turn: [-1.1, 0, 0] });
      return kit.on("pelvis")(ball(1), { colour: shade(dress.skin, 1.25), soft: 1 }, { at: [0, 0.12, -0.36 * width], size: [0.055, 0.07, 0.055] });
    case "wings":
      for (const side of [1, -1])
        kit.on("chest")(ball(1), { colour: dress.main }, { at: [side * 0.2, 0.05 * torso, -0.16 * width * c], size: [0.24, 0.4, 0.04], turn: [0.25, side * 0.55, side * 0.5] });
      return;
    case "scarf":
      kit.on("neck")(ring(), { colour: dress.second }, { at: [0, 0.0, 0.0], size: [0.075 * width, 0.075 * width, 0.3], turn: [Math.PI / 2, 0, 0] });
      return kit.on("chest")(box(), { colour: dress.second }, { at: [0.06, 0.02 * torso, 0.15 * width * c], size: [0.05, 0.22, 0.015], turn: [0, 0, 0.15] });
    case "belt":
      kit.on("pelvis")(ring(), { colour: "#1d1a1c" }, { at: [0, 0.05 * torso, 0.01], size: [0.172 * width * girth.waist, 0.126 * width * girth.waist, 0.32], turn: [Math.PI / 2, 0, 0] });
      return kit.on("pelvis")(ball(1), { colour: gold, metal: 1 }, { at: [0, 0.05 * torso, 0.135 * width * girth.waist], size: [0.085, 0.07, 0.02] });
    case "padlock":
    case "key":
      kit.on("chest")(ring(), { colour: "#c0c6d0", metal: 0.8 }, { at: [0, 0.13 * torso, 0.03], size: [0.11 * width * c, 0.1 * width * c, 0.12], turn: [Math.PI / 2 + 0.55, 0, 0] });
      if (look.extra === "padlock") {
        kit.on("chest")(box(), { colour: gold, metal: 1 }, { at: [0, 0.0, 0.158 * width * c], size: [0.07, 0.065, 0.03] });
        return kit.on("chest")(ring(), { colour: "#c0c6d0", metal: 0.8 }, { at: [0, 0.045, 0.158 * width * c], size: [0.024, 0.03, 0.06] });
      }
      kit.on("chest")(ring(), { colour: gold, metal: 1 }, { at: [0, 0.02, 0.158 * width * c], size: [0.03, 0.03, 0.08] });
      return kit.on("chest")(box(), { colour: gold, metal: 1 }, { at: [0, -0.04, 0.158 * width * c], size: [0.014, 0.07, 0.01] });
    case "gloves":
      for (const side of ["L", "R"] as const)
        kit.on(`wrist${side}`)(tube(), { colour: shade(dress.accent, 0.8) }, { at: [0, -0.01 * hands, 0], size: [0.04 * hands, 0.035, 0.045 * hands] });
      return;
    default:
      return;
  }
}

// Things that are carried, in the right hand, gripped through the fist (the grip runs along the hand's z).
export function heldOf(put: Put, look: Look, dress: Dress): boolean {
  const gold = "#f2c74a";
  const handle = (length: number, colour: string, at = 0): void =>
    put(tube(), { colour }, { at: [0, 0, at], size: [0.016, length, 0.016], turn: [Math.PI / 2, 0, 0] });
  switch (look.extra) {
    case "hammer":
    case "gavel":
      handle(0.34, look.extra === "gavel" ? "#6b4a2b" : "#e6c15a", 0.1);
      put(tube(), { colour: look.extra === "gavel" ? "#6b4a2b" : dress.accent }, { at: [0, 0, 0.29], size: [0.07, 0.2, 0.07], turn: [0, 0, Math.PI / 2] });
      return true;
    case "pickaxe":
      handle(0.42, "#8b5a2b", 0.14);
      put(cone(), { colour: "#c0c6d0", metal: 0.7 }, { at: [0, 0.07, 0.34], size: [0.03, 0.18, 0.03] });
      put(cone(), { colour: "#c0c6d0", metal: 0.7 }, { at: [0, -0.07, 0.34], size: [0.03, 0.18, 0.03], turn: [Math.PI, 0, 0] });
      return true;
    case "sword":
      put(box(), { colour: "#d8dde6", metal: 0.9 }, { at: [0, 0, 0.42], size: [0.012, 0.045, 0.62] });
      put(box(), { colour: gold, metal: 1 }, { at: [0, 0, 0.09], size: [0.02, 0.15, 0.025] });
      handle(0.12, "#3a2414", 0.02);
      return true;
    case "wand":
      handle(0.3, "#2a1a14", 0.1);
      put(ball(1), { colour: gold, shine: 1.2 }, { at: [0, 0, 0.27], size: [0.035, 0.035, 0.035] });
      return true;
    case "mic":
      handle(0.14, "#2a2a2a", 0.02);
      put(ball(1), { colour: "#9aa0a8", metal: 0.7 }, { at: [0, 0, 0.1], size: [0.035, 0.035, 0.035] });
      return true;
    case "magnifier":
      handle(0.14, "#6b4a2b", 0.03);
      put(ring(), { colour: gold, metal: 1 }, { at: [0, 0, 0.16], size: [0.06, 0.06, 0.12], turn: [0, Math.PI / 2, 0] });
      put(ball(1), { colour: "#bfe6ff", shine: 0.3 }, { at: [0, 0, 0.16], size: [0.008, 0.055, 0.055] });
      return true;
    case "ringlight":
      handle(0.4, "#2a2a2a", 0.15);
      put(ring(), { colour: "#ffffff", shine: 1.8 }, { at: [0, 0.0, 0.4], size: [0.1, 0.1, 0.15], turn: [0, Math.PI / 2, 0] });
      return true;
    case "briefcase":
      put(box(), { colour: dress.dark }, { at: [0, -0.16, 0.0], size: [0.1, 0.26, 0.36] });
      put(box(), { colour: gold, metal: 1 }, { at: [0.052, -0.12, 0], size: [0.01, 0.03, 0.06] });
      return true;
    case "shield":
      put(ball(2), { colour: dress.main, metal: 0.4 }, { at: [0.05, -0.02, 0.06], size: [0.04, 0.3, 0.26] });
      put(ball(1), { colour: gold, metal: 1 }, { at: [0.09, -0.02, 0.06], size: [0.02, 0.07, 0.07] });
      return true;
    case "board":
      put(box(), { colour: dress.second }, { at: [0, -0.04, 0.12], size: [0.02, 0.2, 0.78] });
      for (const end of [1, -1]) put(tube(), { colour: "#f2f2f2" }, { at: [0.03, -0.04, 0.12 + end * 0.28], size: [0.03, 0.18, 0.03], turn: [0, 0, Math.PI / 2] });
      return true;
    case "guitar":
      put(ball(2), { colour: dress.accent }, { at: [0, -0.05, -0.12], size: [0.05, 0.17, 0.2] });
      put(box(), { colour: "#2a1a14" }, { at: [0, -0.02, 0.22], size: [0.02, 0.04, 0.5] });
      return true;
    case "sandwich":
      for (const [layer, colour] of [["#e8b86a", 0], ["#5fb84a", 1], ["#c8312c", 2], ["#e8b86a", 3]] as const)
        put(box(), { colour: layer }, { at: [0.02 - colour * 0.022, -0.06, 0.06], size: [0.026, 0.13, 0.15] });
      return true;
    default:
      return false;
  }
}

export const gripSpace = (hands: number) => jointSpace([0.006, -0.09 * hands, 0]);
