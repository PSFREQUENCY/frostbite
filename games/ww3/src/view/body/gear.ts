import type { Look } from "../../roster/looks.ts";
import { ball, box, cone, pill, ring, tube } from "../shapes.ts";
import type { HeadPlan } from "./heads.ts";
import { skullSpace, type Kit, type Put } from "./kit.ts";
import type { Dress } from "./palette.ts";
import { shade } from "./palette.ts";

// What a wrestler wears on their head, in the skull's space (a ball of radius 1, the face toward +z): masks with eye holes, hats,
// hoods, horns, helmets, a crown, goggles, a headset, and every kind of glasses, each set at the height of that species' own eyes.

// Where a species' left eye sits in the skull's space, and how big it is there.
export function eyeIn(plan: HeadPlan): { readonly at: readonly [number, number, number]; readonly size: number } {
  const [cx, cy, cz] = plan.crown.centre;
  const [rx, ry, rz] = plan.crown.radii;
  const [sx, sy, sz] = plan.eyes.shift;
  return {
    at: [(0.031 + sx - cx) / rx, (0.075 + sy - cy) / ry, (0.075 + sz - cz) / rz],
    size: (0.0118 * plan.eyes.size) / rz,
  };
}

// Two lenses in front of the eyes on a bridge, with arms back to the ears: dark shades, clear glasses, or square blocky frames.
export function lenses(put: Put, eye: ReturnType<typeof eyeIn>, kind: "shades" | "glasses" | "noggles" | "goggles", frame: string): void {
  const [x, y, z] = eye.at;
  const front = z + eye.size * 1.35;
  const r = eye.size * 1.45;
  for (const side of [1, -1]) {
    if (kind === "noggles") {
      put(box(), { colour: frame }, { at: [side * x, y, front], size: [r * 2.4, r * 2, 0.08] });
      put(box(), { colour: "#ffffff", ink: 0 }, { at: [side * x - r * 0.3, y, front + 0.05], size: [r * 0.9, r * 1.5, 0.03] });
      put(box(), { colour: "#111111", ink: 0 }, { at: [side * x + r * 0.45, y, front + 0.05], size: [r * 0.9, r * 1.5, 0.03] });
    } else if (kind === "glasses") {
      put(ring(), { colour: frame, metal: 0.6 }, { at: [side * x, y, front], size: [r, r, r] });
    } else {
      put(ball(1), { colour: kind === "goggles" ? "#9fd8ff" : "#121018", metal: 0.9 }, { at: [side * x, y, front - 0.02], size: [r * 1.15, r * 0.9, 0.1] });
      put(ring(), { colour: frame, metal: kind === "goggles" ? 0.3 : 0.8 }, { at: [side * x, y, front], size: [r * 1.15, r * 0.92, r] });
    }
    put(pill(), { colour: frame, ink: 0.4 }, { at: [side * (x + r * 1.1), y + 0.02, front - 0.45], size: [0.03, 0.22, 0.03], turn: [Math.PI / 2, 0, 0] });
  }
  put(pill(), { colour: frame, ink: 0.4 }, { at: [0, y + r * 0.3, front], size: [0.035, x - r, 0.035], turn: [0, 0, Math.PI / 2] });
  if (kind === "goggles")
    put(tube(), { colour: shade(frame, 0.6) }, { at: [0, y + 0.02, -0.02], size: [1.04, 0.16, 1.04] });
}

function holes(put: Put, eye: ReturnType<typeof eyeIn>, colour: string): void {
  const [x, y, z] = eye.at;
  for (const side of [1, -1]) put(ball(1), { colour, ink: 0.3 }, { at: [side * x, y, z + eye.size * 1.6], size: [eye.size * 2.6, eye.size * 1.8, 0.08] });
}

// A hat's brim and crown, or a cone of a hat, or a ring of a crown.
const brim = (put: Put, colour: string, y: number, width: number): void =>
  put(tube(), { colour }, { at: [0, y, 0.04], size: [width, 0.06, width * 1.02] });

export function gearOf(kit: Kit, plan: HeadPlan, look: Look, dress: Dress): void {
  const put = kit.on("head", skullSpace(kit.frame, plan.crown.centre, plan.crown.radii));
  const eye = eyeIn(plan);
  const { accent, dark, main, second } = dress;
  const gold = "#f2c74a";
  switch (look.gear) {
    case "horn":
      return put(cone(), { colour: "#f0d27a", metal: 0.7 }, { at: [0, 1.05, 0.5], size: [0.16, 0.8, 0.16], turn: [0.55, 0, 0] });
    case "shades":
    case "glasses":
    case "noggles":
    case "goggles":
      return lenses(put, eye, look.gear, look.gear === "noggles" ? "#d22209" : look.gear === "goggles" ? accent : "#262626");
    case "visor":
      return put(box(), { colour: accent, ink: 0.4, shine: 1.6 }, { at: [0, eye.at[1], eye.at[2] + eye.size * 1.6], size: [1.75, eye.size * 2.4, 0.32] });
    case "samurai":
    case "helmet":
    case "viking": {
      put(ball(2), { colour: look.gear === "samurai" ? dark : main, metal: 0.45 }, { at: [0, 0.22, -0.04], size: [1.16, 1.06, 1.16] });
      if (look.gear === "samurai") put(box(), { colour: gold, metal: 0.8 }, { at: [0, 0.9, 0.62], size: [0.9, 0.5, 0.06], turn: [0.35, 0, 0] });
      if (look.gear === "helmet") put(box(), { colour: second }, { at: [0, 1.15, -0.05], size: [0.16, 0.42, 1.3] });
      if (look.gear === "viking")
        for (const side of [1, -1])
          put(cone(), { colour: "#efe2c4" }, { at: [side * 1.15, 0.65, 0], size: [0.2, 0.8, 0.2], turn: [0, 0, -side * 0.9] });
      return;
    }
    case "hood":
      put(ball(2), { colour: main }, { at: [0, 0.16, -0.22], size: [1.24, 1.22, 1.16] });
      return put(cone(), { colour: main }, { at: [0, 0.7, -0.8], size: [0.5, 0.8, 0.5], turn: [-1.1, 0, 0] });
    case "ninja":
      put(ball(2), { colour: main }, { at: [0, 0.3, -0.04], size: [1.1, 0.86, 1.1] });
      return put(ball(2), { colour: main }, { at: [0, -0.55, 0.22], size: [1.0, 0.5, 1.02] });
    case "mask":
    case "luchador":
    case "wraps":
      put(ball(2), { colour: look.gear === "wraps" ? "#e8dcc0" : main }, { at: [0, 0, 0.02], size: [1.08, 1.1, 1.13] });
      if (look.gear === "luchador")
        for (const side of [1, -1])
          put(pill(), { colour: accent, shine: 0.4 }, { at: [side * 0.55, 0.42, 0.85], size: [0.07, 0.25, 0.07], turn: [0, 0, side * 0.9] });
      if (look.gear === "wraps")
        for (let band = 0; band < 5; band += 1)
          put(tube(), { colour: shade("#e8dcc0", 0.86) }, { at: [0, 0.7 - band * 0.34, 0.02], size: [1.1, 0.05, 1.15], turn: [0.25 - band * 0.1, 0, 0.12 * (band % 2 === 0 ? 1 : -1)] });
      return holes(put, eye, look.gear === "wraps" ? "#2a1a14" : "#f4efe6");
    case "chef":
      put(tube(), { colour: "#f7f3ea" }, { at: [0, 1.15, 0], size: [0.8, 0.72, 0.8] });
      return put(ball(1), { colour: "#f7f3ea" }, { at: [0, 1.62, 0], size: [0.98, 0.56, 0.98] });
    case "laurel":
      return put(ring(), { colour: "#e8c26a", metal: 0.8 }, { at: [0, 0.55, -0.05], size: [1.04, 1.04, 0.62], turn: [Math.PI / 2 - 0.25, 0, 0] });
    case "crown":
    case "tiara": {
      const tall = look.gear === "crown";
      put(tube(), { colour: gold, metal: 1 }, { at: [0, tall ? 1.0 : 0.82, -0.04], size: [tall ? 0.78 : 0.95, tall ? 0.36 : 0.12, tall ? 0.78 : 0.95] });
      for (let point = 0; point < (tall ? 7 : 5); point += 1) {
        const a = tall ? (point / 7) * Math.PI * 2 : -0.9 + point * 0.45;
        const reach = tall ? 0.78 : 0.95;
        put(cone(), { colour: gold, metal: 1 }, { at: [Math.sin(a) * reach, tall ? 1.32 : 0.96, Math.cos(a) * reach - 0.04], size: [0.1, tall ? 0.32 : 0.2, 0.1] });
        put(ball(1), { colour: point % 2 === 0 ? "#e8304a" : "#4ad2ff", metal: 1, shine: 0.4 }, { at: [Math.sin(a) * (reach + 0.02), tall ? 1.05 : 0.86, Math.cos(a) * (reach + 0.02) - 0.04], size: [0.07, 0.07, 0.07] });
      }
      return;
    }
    case "tricorn":
      put(cone(), { colour: dark }, { at: [0, 1.0, 0], size: [1.45, 0.5, 1.2] });
      return put(ball(1), { colour: dark }, { at: [0, 0.82, 0], size: [1.42, 0.18, 1.28] });
    case "cowboy":
      brim(put, shade(main, 0.6), 0.62, 1.75);
      put(tube(), { colour: shade(main, 0.6) }, { at: [0, 1.0, -0.02], size: [0.86, 0.72, 0.9] });
      return put(tube(), { colour: accent }, { at: [0, 0.74, -0.02], size: [0.88, 0.1, 0.92] });
    case "wizard":
    case "gnome": {
      const colour = look.gear === "gnome" ? "#c8312c" : main;
      if (look.gear === "wizard") brim(put, colour, 0.62, 1.7);
      put(cone(), { colour }, { at: [0, 1.45, -0.1], size: [look.gear === "gnome" ? 0.98 : 0.85, 1.9, look.gear === "gnome" ? 0.98 : 0.85], turn: [-0.18, 0, 0] });
      if (look.gear === "wizard")
        for (let star = 0; star < 5; star += 1)
          put(ball(1), { colour: gold, shine: 0.9 }, { at: [Math.sin(star * 1.9) * 0.5, 1.05 + star * 0.22, Math.cos(star * 1.9) * 0.42 - 0.05], size: [0.07, 0.07, 0.07] });
      return;
    }
    case "cap":
      put(ball(2), { colour: main }, { at: [0, 0.38, -0.02], size: [1.1, 0.78, 1.1] });
      put(tube(), { colour: dark }, { at: [0, 0.38, 0.72], size: [0.86, 0.06, 0.62], turn: [-0.12, 0, 0] });
      return put(ball(1), { colour: gold, metal: 1 }, { at: [0, 0.82, 0.86], size: [0.14, 0.14, 0.05] });
    case "bandana":
      put(ball(2), { colour: main }, { at: [0, 0.3, -0.03], size: [1.1, 0.8, 1.1] });
      return put(ball(1), { colour: main }, { at: [0, 0.1, -1.08], size: [0.24, 0.24, 0.2] });
    case "headband":
      return put(tube(), { colour: main }, { at: [0, 0.4, 0], size: [1.07, 0.2, 1.07] });
    case "headset":
      put(pill(), { colour: dark, ink: 0.5 }, { at: [0, 0.95, -0.05], size: [0.06, 0.95, 0.06], turn: [0, 0, Math.PI / 2] });
      for (const side of [1, -1]) put(tube(), { colour: dark }, { at: [side * 1.02, 0, -0.05], size: [0.32, 0.14, 0.32], turn: [0, 0, Math.PI / 2] });
      put(pill(), { colour: dark, ink: 0.4 }, { at: [0.75, -0.6, 0.55], size: [0.03, 0.32, 0.03], turn: [0.9, 0, 0.6] });
      return put(ball(1), { colour: accent, shine: 0.6 }, { at: [0.42, -0.85, 0.95], size: [0.09, 0.09, 0.09] });
    case "knit":
    case "beanie": {
      const wool = look.gear === "knit" ? second : accent;
      put(ball(2), { colour: wool }, { at: [0, 0.4, -0.04], size: [1.12, 0.88, 1.12] });
      put(tube(), { colour: shade(wool, 0.8) }, { at: [0, 0.14, 0], size: [1.12, 0.22, 1.12] });
      if (look.gear === "beanie") put(ball(1), { colour: "#f7f3ea" }, { at: [0, 1.28, 0], size: [0.3, 0.3, 0.3] });
      return;
    }
    default:
      return;
  }
}
