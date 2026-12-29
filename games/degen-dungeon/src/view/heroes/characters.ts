import type { CreatureName } from "./shape.ts";
import type { SkinLook } from "./skin.ts";
import type { DangleSpec } from "./springs.ts";

// Who each hero is, in the way it moves (after Floe Run's). Cover the picture and it should still be told from how it runs: Nib flaps, Lumen
// trots with his lamp swinging, Hrimm and Dip roll from side to side, Volt gallops, Chip bounds, Mint is light on her feet, Rally charges.
export interface Character {
  // How tall it is as sculpted, from the ground to the top of its head (hats and horns stand above that), and how high its hips are.
  readonly tall: number;
  readonly hip: number;
  readonly look: SkinLook;
  readonly lid: string;
  // The legs, and where in the stride each foot comes down.
  readonly legs: readonly (readonly [
    thigh: string,
    shin: string,
    foot: string,
    beat: number,
  ])[];
  readonly dangles: readonly DangleSpec[];
  // How far it springs up at each step, rolls from side to side, and leans into a run.
  readonly bounce: number;
  readonly roll: number;
  readonly lean: number;
  readonly swing: number;
  // How far the elbows stay bent on the run.
  readonly elbow: number;
  // How quickly it comes round and settles: light things are quick, heavy ones are not.
  readonly weight: number;
  readonly quad: boolean;
}

const two = [
  ["leg.L", "shin.L", "foot.L", 0],
  ["leg.R", "shin.R", "foot.R", 0.5],
] as const;
const chain = (
  name: string,
  many: number,
  from: Omit<DangleSpec, "bone">,
): readonly DangleSpec[] =>
  Array.from({ length: many }, (_, k) => ({
    ...from,
    bone: `${name}.${String(k + 1)}`,
    loose: from.loose * (1 + k * 0.25),
    stiff: from.stiff / (1 + k * 0.45),
  }));
const pair = (from: DangleSpec): readonly DangleSpec[] => [
  { ...from, bone: `${from.bone}.L` },
  { ...from, bone: `${from.bone}.R` },
];

const ears = pair({ bone: "ear", hang: "up", loose: 0.09, stiff: 120 });
// Somebody dressed for the city, on two legs.
const person = {
  bounce: 0.06,
  dangles: ears,
  elbow: 0.7,
  hip: 0.43,
  lean: 0.2,
  legs: two,
  quad: false,
  roll: 0.07,
  swing: 0.65,
  weight: 1,
} as const;

export const characters: Readonly<Record<CreatureName, Character>> = {
  bit: {
    ...person,
    bounce: 0.045,
    dangles: [{ bone: "tuft", hang: "up", loose: 0.09, stiff: 190 }],
    elbow: 0.5,
    hip: 0.4,
    lid: "#0a1216",
    look: { edge: "#bfeaff", fuzz: 0.02, rough: 0.28 },
    tall: 1.04,
    weight: 1.1,
  },
  chip: {
    ...person,
    bounce: 0.075,
    lid: "#8a5527",
    look: { edge: "#ffe3bd", fur: 0.017, fuzz: 0.12 },
    tall: 1.1,
    weight: 0.85,
    dangles: [
      ...ears,
      ...chain("tail", 3, {
        flutter: 0.12,
        hang: "back",
        loose: 0.05,
        stiff: 95,
      }),
    ],
  },
  dip: {
    ...person,
    bounce: 0.05,
    elbow: 0.35,
    hip: 0.42,
    lean: 0.15,
    lid: "#5b3921",
    look: { edge: "#ffe0b8", fur: 0.026, fuzz: 0.1 },
    roll: 0.13,
    tall: 1.12,
    weight: 1.5,
  },
  mint: {
    ...person,
    bounce: 0.055,
    hip: 0.42,
    lid: "#f3dfe2",
    look: { edge: "#ffe1ee", fur: 0.016, fuzz: 0.14 },
    roll: 0.04,
    tall: 1.05,
    weight: 0.8,
    dangles: [
      ...ears,
      ...chain("tail", 4, {
        flutter: 0.06,
        hang: "back",
        loose: 0.045,
        stiff: 80,
      }),
    ],
  },
  omen: {
    ...person,
    bounce: 0.035,
    elbow: 0.6,
    hip: 0.47,
    lid: "#74462a",
    look: { edge: "#cdb9ff", fur: 0.014, fuzz: 0.1 },
    roll: 0.05,
    swing: 0.45,
    tall: 1.1,
    dangles: [
      { bone: "beard", hang: "down", loose: 0.05, stiff: 90 },
      { bone: "hat", hang: "up", loose: 0.05, stiff: 110 },
      ...pair({ bone: "hem", hang: "down", loose: 0.07, stiff: 85 }),
    ],
  },
  // Not a hero but any of them behind a statue's mask: an athlete in stone.
  runner: {
    ...person,
    bounce: 0.075,
    dangles: [],
    hip: 0.5,
    lean: 0.32,
    lid: "#b8b8b8",
    look: { edge: "#000000", fuzz: 0, rough: 0.42 },
    roll: 0.04,
    tall: 1.03,
  },
  rally: {
    ...person,
    bounce: 0.045,
    hip: 0.44,
    lean: 0.28,
    lid: "#6d3419",
    look: { edge: "#ffd9b0", fur: 0.014, fuzz: 0.08 },
    roll: 0.1,
    tall: 1.13,
    weight: 1.45,
    dangles: [
      ...ears,
      ...chain("tail", 3, { hang: "down", loose: 0.09, stiff: 70 }),
    ],
  },
  slip: {
    ...person,
    bounce: 0.065,
    hip: 0.46,
    lid: "#d9c8ee",
    look: { edge: "#ffd9ff", fur: 0.015, fuzz: 0.16 },
    roll: 0.05,
    tall: 1.16,
    weight: 0.85,
    dangles: [
      ...ears,
      ...chain("mane", 3, {
        flutter: 0.12,
        hang: "down",
        loose: 0.05,
        stiff: 85,
      }),
      ...chain("tail", 4, {
        flutter: 0.12,
        hang: "down",
        loose: 0.06,
        stiff: 75,
      }),
    ],
  },
  hrimm: {
    tall: 1.12,
    hip: 0.34,
    bounce: 0.05,
    dangles: [{ bone: "beard", hang: "down", loose: 0.05, stiff: 90 }],
    lean: 0.16,
    legs: two,
    lid: "#456fb4",
    look: { fur: 0.03, edge: "#8fe9ff", fuzz: 0.05, rough: 0.6 },
    quad: false,
    roll: 0.13,
    elbow: 0.15,
    swing: 0.75,
    weight: 1.7,
  },
  lumen: {
    tall: 1.0,
    hip: 0.28,
    bounce: 0.05,
    dangles: [
      { bone: "beard", hang: "down", loose: 0.06, stiff: 110 },
      { bone: "lamp", hang: "down", loose: 0.1, stiff: 45 },
      ...pair({ bone: "coat", hang: "down", loose: 0.09, stiff: 90 }),
      ...chain("wisp", 3, {
        flutter: 0.18,
        hang: "back",
        loose: 0.05,
        stiff: 60,
      }),
    ],
    lean: 0.2,
    legs: two,
    lid: "#7fcdf2",
    look: { fur: 0.016, edge: "#c9f4ff", fuzz: 0.1, spirit: 1 },
    quad: false,
    roll: 0.05,
    elbow: 0.7,
    swing: 0.55,
    weight: 1,
  },
  nib: {
    tall: 1.0,
    hip: 0.25,
    bounce: 0.07,
    dangles: [
      ...pair({ bone: "ear", hang: "up", loose: 0.09, stiff: 120 }),
      ...chain("tail", 4, {
        flutter: 0.05,
        hang: "back",
        loose: 0.05,
        stiff: 95,
      }),
    ],
    lean: 0.26,
    legs: two,
    lid: "#3a9fd4",
    look: { edge: "#c9f4ff", fuzz: 0.12 },
    quad: false,
    roll: 0.07,
    elbow: 0.7,
    swing: 0.5,
    weight: 0.9,
  },
  volt: {
    tall: 1.08,
    hip: 0.44,
    bounce: 0.06,
    dangles: [
      ...pair({ bone: "ear", hang: "up", loose: 0.09, stiff: 130 }),
      ...chain("tail", 1, { hang: "back", loose: 0.1, stiff: 140 }),
    ],
    lean: 0.05,
    legs: [
      ["fleg.L", "fshin.L", "ffoot.L", 0],
      ["fleg.R", "fshin.R", "ffoot.R", 0.14],
      ["bleg.L", "bshin.L", "bfoot.L", 0.52],
      ["bleg.R", "bshin.R", "bfoot.R", 0.66],
    ],
    lid: "#23b9d8",
    look: { fur: 0.02, edge: "#8af4ff", fuzz: 0.15, holo: 1 },
    quad: true,
    roll: 0.03,
    elbow: 0,
    swing: 0,
    weight: 1,
  },
};
