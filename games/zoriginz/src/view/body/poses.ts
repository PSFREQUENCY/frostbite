import type { Expression } from "./faces.ts";

// The body's authored poses and the face's expressions. A pose turns some joints from their rest (degrees, about x, y and z): a name
// ending in X turns both sides (the right mirrored), one ending in .L or .R one side, always written as for the left. A pose may swing
// between its turns and a second set (`alt`) over a period, own the legs (kneeling, crouching), lower the hips and close the hands.
export type PoseName =
  | "afraid"
  | "bow"
  | "bribe"
  | "carry"
  | "cheer"
  | "climb"
  | "hammer"
  | "kneel"
  | "observe"
  | "offer"
  | "pray"
  | "protect"
  | "sabotage"
  | "steal"
  | "talk"
  | "teach"
  | "threaten"
  | "trade"
  | "wave";

export type Turns = Readonly<Record<string, readonly [number, number, number]>>;

export interface Pose {
  readonly alt?: Turns;
  readonly drop?: number;
  readonly face?: Expression;
  // How closed each hand is, 0 open to 1 a fist (left, right); -1 points with the index finger.
  readonly hands?: readonly [number, number];
  readonly legs?: boolean;
  readonly period?: number;
  readonly turns: Turns;
}

// Standing at ease: the arms brought down from the 45 degrees they are bound at, the elbows soft.
export const stand: Turns = {
  elbowX: [-12, 0, 0],
  hipX: [0, 0, -2.5],
  shoulderX: [4, 0, -39],
};

export const poses: Readonly<Record<PoseName, Pose>> = {
  afraid: {
    face: "afraid",
    hands: [0.3, 0.3],
    turns: {
      elbowX: [-112, 0, 0],
      neck: [10, 0, 0],
      shoulderX: [-62, 0, -22],
      spine1: [-10, 0, 0],
    },
  },
  bow: {
    face: "calm",
    hands: [0.2, 0.2],
    turns: {
      elbowX: [-40, 0, 0],
      neck: [24, 0, 0],
      shoulderX: [-18, 0, -40],
      spine1: [26, 0, 0],
      spine2: [12, 0, 0],
    },
  },
  bribe: {
    face: "wary",
    hands: [0.3, 0.55],
    turns: {
      "elbow.R": [-72, 0, 0],
      neck: [0, 28, 0],
      "shoulder.R": [-26, 0, -36],
    },
  },
  carry: {
    face: "focus",
    hands: [0.65, 0.65],
    turns: {
      elbowX: [-92, 0, 0],
      shoulderX: [-38, 0, -30],
      spine1: [-6, 0, 0],
    },
  },
  cheer: {
    alt: { shoulderX: [-20, 0, 116] },
    face: "warm",
    hands: [0.9, 0.9],
    period: 0.6,
    turns: { elbowX: [-16, 0, 0], shoulderX: [-20, 0, 100] },
  },
  climb: {
    alt: {
      "elbow.L": [-72, 0, 0],
      "elbow.R": [-28, 0, 0],
      "hip.L": [-8, 0, 0],
      "hip.R": [-48, 0, 0],
      "knee.L": [16, 0, 0],
      "knee.R": [80, 0, 0],
      "shoulder.L": [-118, 0, -16],
      "shoulder.R": [-150, 0, -12],
    },
    face: "focus",
    hands: [0.7, 0.7],
    legs: true,
    period: 1.3,
    turns: {
      "elbow.L": [-28, 0, 0],
      "elbow.R": [-72, 0, 0],
      "hip.L": [-48, 0, 0],
      "hip.R": [-8, 0, 0],
      "knee.L": [80, 0, 0],
      "knee.R": [16, 0, 0],
      "shoulder.L": [-150, 0, -12],
      "shoulder.R": [-118, 0, -16],
    },
  },
  hammer: {
    alt: {
      "elbow.R": [-22, 0, 0],
      "shoulder.R": [-34, 0, -30],
      spine1: [16, 0, 0],
    },
    face: "focus",
    hands: [0.8, 1],
    period: 0.9,
    turns: {
      "elbow.L": [-70, 0, 0],
      "elbow.R": [-92, 0, 0],
      "shoulder.L": [-40, 0, -30],
      "shoulder.R": [-96, 0, -18],
      spine1: [8, 0, 0],
    },
  },
  kneel: {
    drop: 0.44,
    face: "awe",
    hands: [0.25, 0.25],
    legs: true,
    turns: {
      "ankle.R": [38, 0, 0],
      elbowX: [-96, 0, 0],
      forearmX: [0, 40, 0],
      "hip.L": [-94, 0, 0],
      "hip.R": [6, 0, 0],
      "knee.L": [94, 0, 0],
      "knee.R": [116, 0, 0],
      neck: [-14, 0, 0],
      shoulderX: [-34, 0, -36],
      spine1: [6, 0, 0],
    },
  },
  observe: {
    alt: { neck: [-6, -22, 0] },
    hands: [0.2, 0.1],
    period: 2.6,
    turns: {
      "elbow.R": [-128, 0, 0],
      neck: [-6, 22, 0],
      "shoulder.R": [-96, 0, -28],
      "wrist.R": [0, 0, -18],
    },
  },
  offer: {
    face: "warm",
    hands: [0.12, 0.12],
    turns: {
      elbowX: [-34, 0, 0],
      forearmX: [0, 70, 0],
      neck: [12, 0, 0],
      shoulderX: [-54, 0, -34],
      spine1: [8, 0, 0],
    },
  },
  pray: {
    face: "calm",
    hands: [0.05, 0.05],
    turns: {
      elbowX: [-78, 0, 0],
      forearmX: [0, 35, 0],
      neck: [16, 0, 0],
      shoulderX: [-34, 0, -52],
    },
  },
  protect: {
    drop: 0.03,
    face: "hostile",
    hands: [0.4, 0.4],
    legs: true,
    turns: {
      elbowX: [-16, 0, 0],
      hipX: [0, 0, 9],
      kneeX: [12, 0, 0],
      shoulderX: [-22, 0, 34],
      spine1: [-6, 0, 0],
    },
  },
  sabotage: {
    alt: { elbowX: [-74, 0, 0] },
    drop: 0.42,
    face: "wary",
    hands: [0.7, 0.7],
    legs: true,
    period: 0.5,
    turns: {
      "ankle.R": [36, 0, 0],
      elbowX: [-40, 0, 0],
      "hip.L": [-90, 0, 0],
      "hip.R": [10, 0, 0],
      "knee.L": [90, 0, 0],
      "knee.R": [118, 0, 0],
      shoulderX: [-52, 0, -36],
      spine1: [22, 0, 0],
    },
  },
  steal: {
    drop: 0.18,
    face: "wary",
    hands: [0.3, 0.45],
    legs: true,
    turns: {
      "elbow.R": [-22, 0, 0],
      hipX: [-36, 0, 0],
      kneeX: [56, 0, 0],
      ankleX: [-18, 0, 0],
      neck: [-18, 0, 0],
      "shoulder.R": [-52, 0, -22],
      spine1: [26, 0, 0],
      spine2: [10, 0, 0],
    },
  },
  talk: {
    alt: { "elbow.R": [-82, 0, 0], "shoulder.R": [-32, 0, -28] },
    face: "warm",
    hands: [0.2, 0.15],
    period: 1.4,
    turns: { elbowX: [-58, 0, 0], shoulderX: [-20, 0, -36] },
  },
  teach: {
    alt: { "wrist.R": [0, 0, 18] },
    face: "warm",
    hands: [0.1, -1],
    period: 0.8,
    turns: {
      "elbow.L": [-50, 0, 0],
      "elbow.R": [-82, 0, 0],
      "shoulder.L": [-26, 0, -30],
      "shoulder.R": [-62, 0, -18],
    },
  },
  threaten: {
    face: "hostile",
    hands: [1, 1],
    turns: {
      "elbow.L": [-60, 0, 0],
      "elbow.R": [-100, 0, 0],
      "shoulder.L": [-20, 0, -38],
      "shoulder.R": [-72, 0, -28],
      spine1: [12, 0, 0],
    },
  },
  trade: {
    face: "warm",
    hands: [0.2, 0.15],
    turns: {
      "elbow.R": [-30, 0, 0],
      "forearm.R": [0, 70, 0],
      "shoulder.R": [-46, 0, -34],
    },
  },
  wave: {
    alt: { "elbow.R": [-18, 0, 0] },
    face: "warm",
    hands: [0.15, 0.05],
    period: 0.5,
    turns: { "elbow.R": [-62, 0, 0], "shoulder.R": [-30, 0, 86] },
  },
};
