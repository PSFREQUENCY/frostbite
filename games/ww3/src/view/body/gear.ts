import type { Look } from "../../roster/looks.ts";
import { ball, box, cone, pill, ring, tube } from "../shapes.ts";
import type { HeadPlan } from "./heads.ts";
import { skullSpace, type Kit, type Put } from "./kit.ts";
import type { Dress } from "./palette.ts";
import { shade } from "./palette.ts";
import { hatsOf } from "./hats.ts";

// What a wrestler wears on their head, in the skull's space (a ball of radius 1, the face toward +z): masks with eye holes, hats,
// hoods, horns, helmets, a crown, goggles, a headset, and every kind of glasses, each set at the height of that species' own eyes.

// Where a species' left eye sits in the skull's space, and how big it is there.
export function eyeIn(plan: HeadPlan): {
  readonly at: readonly [number, number, number];
  readonly size: number;
} {
  const [cx, cy, cz] = plan.crown.centre;
  const [rx, ry, rz] = plan.crown.radii;
  const [sx, sy, sz] = plan.eyes.shift;
  return {
    at: [
      (0.031 + sx - cx) / rx,
      (0.075 + sy - cy) / ry,
      (0.075 + sz - cz) / rz,
    ],
    size: (0.0118 * plan.eyes.size) / rz,
  };
}

// Two lenses in front of the eyes on a bridge, with arms back to the ears: dark shades, clear glasses, or square blocky frames.
export function lenses(
  put: Put,
  eye: ReturnType<typeof eyeIn>,
  kind: "shades" | "glasses" | "noggles" | "goggles",
  frame: string,
): void {
  const [x, y, z] = eye.at;
  const front = z + eye.size * 1.35;
  const r = eye.size * 1.45;
  for (const side of [1, -1]) {
    if (kind === "noggles") {
      put(
        box(),
        { colour: frame },
        { at: [side * x, y, front], size: [r * 2.4, r * 2, 0.08] },
      );
      put(
        box(),
        { colour: "#ffffff", ink: 0 },
        {
          at: [side * x - r * 0.3, y, front + 0.05],
          size: [r * 0.9, r * 1.5, 0.03],
        },
      );
      put(
        box(),
        { colour: "#111111", ink: 0 },
        {
          at: [side * x + r * 0.45, y, front + 0.05],
          size: [r * 0.9, r * 1.5, 0.03],
        },
      );
    } else if (kind === "glasses") {
      put(
        ring(),
        { colour: frame, metal: 0.6 },
        { at: [side * x, y, front], size: [r, r, r] },
      );
    } else {
      put(
        ball(1),
        { colour: kind === "goggles" ? "#9fd8ff" : "#121018", metal: 0.9 },
        { at: [side * x, y, front - 0.02], size: [r * 1.15, r * 0.9, 0.1] },
      );
      put(
        ring(),
        { colour: frame, metal: kind === "goggles" ? 0.3 : 0.8 },
        { at: [side * x, y, front], size: [r * 1.15, r * 0.92, r] },
      );
    }
    put(
      pill(),
      { colour: frame, ink: 0.4 },
      {
        at: [side * (x + r * 1.1), y + 0.02, front - 0.45],
        size: [0.03, 0.22, 0.03],
        turn: [Math.PI / 2, 0, 0],
      },
    );
  }
  put(
    pill(),
    { colour: frame, ink: 0.4 },
    {
      at: [0, y + r * 0.3, front],
      size: [0.035, x - r, 0.035],
      turn: [0, 0, Math.PI / 2],
    },
  );
  if (kind === "goggles")
    put(
      tube(),
      { colour: shade(frame, 0.6) },
      { at: [0, y + 0.02, -0.02], size: [1.04, 0.16, 1.04] },
    );
}

function holes(put: Put, eye: ReturnType<typeof eyeIn>, colour: string): void {
  const [x, y, z] = eye.at;
  for (const side of [1, -1])
    put(
      ball(1),
      { colour, ink: 0.3 },
      {
        at: [side * x, y, z + eye.size * 1.6],
        size: [eye.size * 2.6, eye.size * 1.8, 0.08],
      },
    );
}

export function gearOf(
  kit: Kit,
  plan: HeadPlan,
  look: Look,
  dress: Dress,
): void {
  const put = kit.on(
    "head",
    skullSpace(kit.frame, plan.crown.centre, plan.crown.radii),
  );
  const eye = eyeIn(plan);
  const { accent, dark, main, second } = dress;
  const gold = "#f2c74a";
  switch (look.gear) {
    case "horn":
      return put(
        cone(),
        { colour: "#f0d27a", metal: 0.7 },
        { at: [0, 1.05, 0.5], size: [0.16, 0.8, 0.16], turn: [0.55, 0, 0] },
      );
    case "shades":
    case "glasses":
    case "noggles":
    case "goggles":
      return lenses(
        put,
        eye,
        look.gear,
        look.gear === "noggles"
          ? "#d22209"
          : look.gear === "goggles"
            ? accent
            : "#262626",
      );
    case "visor":
      return put(
        box(),
        { colour: accent, ink: 0.4, shine: 1.6 },
        {
          at: [0, eye.at[1], eye.at[2] + eye.size * 1.6],
          size: [1.75, eye.size * 2.4, 0.32],
        },
      );
    case "samurai":
    case "helmet":
    case "viking": {
      put(
        ball(2),
        { colour: look.gear === "samurai" ? dark : main, metal: 0.45 },
        { at: [0, 0.22, -0.04], size: [1.16, 1.06, 1.16] },
      );
      if (look.gear === "samurai")
        put(
          box(),
          { colour: gold, metal: 0.8 },
          { at: [0, 0.9, 0.62], size: [0.9, 0.5, 0.06], turn: [0.35, 0, 0] },
        );
      if (look.gear === "helmet")
        put(
          box(),
          { colour: second },
          { at: [0, 1.15, -0.05], size: [0.16, 0.42, 1.3] },
        );
      if (look.gear === "viking")
        for (const side of [1, -1])
          put(
            cone(),
            { colour: "#efe2c4" },
            {
              at: [side * 1.15, 0.65, 0],
              size: [0.2, 0.8, 0.2],
              turn: [0, 0, -side * 0.9],
            },
          );
      return;
    }
    case "hood":
      put(
        ball(2),
        { colour: main },
        { at: [0, 0.16, -0.22], size: [1.24, 1.22, 1.16] },
      );
      return put(
        cone(),
        { colour: main },
        { at: [0, 0.7, -0.8], size: [0.5, 0.8, 0.5], turn: [-1.1, 0, 0] },
      );
    case "ninja":
      put(
        ball(2),
        { colour: main },
        { at: [0, 0.3, -0.04], size: [1.1, 0.86, 1.1] },
      );
      return put(
        ball(2),
        { colour: main },
        { at: [0, -0.55, 0.22], size: [1.0, 0.5, 1.02] },
      );
    case "mask":
    case "luchador":
    case "wraps":
      put(
        ball(2),
        { colour: look.gear === "wraps" ? "#e8dcc0" : main },
        { at: [0, 0, 0.02], size: [1.08, 1.1, 1.13] },
      );
      if (look.gear === "luchador")
        for (const side of [1, -1])
          put(
            pill(),
            { colour: accent, shine: 0.4 },
            {
              at: [side * 0.55, 0.42, 0.85],
              size: [0.07, 0.25, 0.07],
              turn: [0, 0, side * 0.9],
            },
          );
      if (look.gear === "wraps")
        for (let band = 0; band < 5; band += 1)
          put(
            tube(),
            { colour: shade("#e8dcc0", 0.86) },
            {
              at: [0, 0.7 - band * 0.34, 0.02],
              size: [1.1, 0.05, 1.15],
              turn: [0.25 - band * 0.1, 0, 0.12 * (band % 2 === 0 ? 1 : -1)],
            },
          );
      return holes(put, eye, look.gear === "wraps" ? "#2a1a14" : "#f4efe6");
    default:
      return hatsOf(put, eye, look, dress);
  }
}
