import { Vector3 } from "three";

import type { Species } from "../../roster/looks.ts";
import type { Frame } from "./frame.ts";
import {
  ball,
  capsule,
  ellipsoid,
  jointAt,
  regions,
  type Element,
  type Options,
  type Region,
} from "./shape.ts";

// Every species' head, sculpted in the head's finer pass on top of the same neck: a person's skull, cheeks, nose, jaw and ears; a dog's
// snout and pricked ears; a frog's wide mouth and the bumps its eyes sit in; a dragon's horns. Each element is one line, in head units
// (metres for an adult head, before the head's own scale), from the head joint: "b" a ball (x y z radius), "c" a capsule (x y z to x y z,
// radius), "e" an ellipsoid (x y z, radii); then its region and the joints it follows ("head", "jaw", or shares like "head:.6,jaw:.4");
// "neg" carves instead of adding, "hard" keeps an edge crisp. A line starting "2" is sculpted on both sides, mirrored across x. Robots,
// blocks and pixel heads are built of hard pieces instead (see `face.ts`), so only their neck melts.

export interface Eyes {
  // How far each eye sits from its eye joint (head units, for the left; the right mirrors), and its size against a person's.
  readonly shift: readonly [number, number, number];
  readonly size: number;
  // Eyes that are all dark (no whites), and whether a brow is drawn over them.
  readonly dark: boolean;
  readonly brows: boolean;
}

export interface Crown {
  readonly centre: readonly [number, number, number];
  readonly radii: readonly [number, number, number];
}

export interface HeadPlan {
  readonly elements: Element[];
  readonly eyes: Eyes;
  readonly lips: boolean;
  readonly hard: boolean;
  // The skull, where hair and hats sit: the first ellipsoid of the species' table (a hard head's box, for the others).
  readonly crown: Crown;
}

const hardCrown: Crown = { centre: [0, 0.112, 0.004], radii: [0.088, 0.094, 0.092] };

function crownOf(table: string | undefined): Crown {
  const line = (table ?? "").split("\n").find((row) => row.trim().startsWith("e "));
  const n = (line ?? "").trim().split(/\s+/).slice(1, 7).map(Number);
  if (n.length < 6 || n.some((value) => Number.isNaN(value))) return hardCrown;
  return { centre: [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0], radii: [n[3] ?? 0, n[4] ?? 0, n[5] ?? 0] };
}

const tables: Readonly<Partial<Record<Species, string>>> = {
  human: `
e 0 .105 -.002 .077 .096 .1 skin head
e 0 .065 -.05 .064 .06 .055 skin head
e 0 .055 .03 .066 .07 .06 skin head
e 0 .098 .078 .052 .011 .014 skin head
c 0 .085 .09 0 .055 .107 .009 skin head
b 0 .05 .107 .016 skin head
e 0 .03 .07 .035 .022 .024 skin head:.6,jaw:.4
e 0 -.006 .066 .031 .022 .024 skin jaw
2b .045 .06 .06 .021 skin head
2b .031 .077 .086 .018 skin head neg
2b .014 .045 .097 .011 skin head
2c .06 .035 0 .024 0 .062 .017 skin jaw:.7,head:.3
2e .078 .068 -.004 .011 .026 .017 skin head`,
  ape: `
e 0 .115 -.012 .085 .09 .095 skin head
e 0 .1 .07 .078 .02 .028 skin head
e 0 .045 .078 .062 .047 .047 muzzle head:.6,jaw:.4
e 0 .006 .066 .052 .03 .04 muzzle jaw
2b .015 .062 .12 .009 muzzle head neg
2b .088 .085 0 .024 skin head
2b .05 .055 .05 .03 skin head
2b .031 .075 .082 .017 skin head neg`,
  dog: `
e 0 .11 -.01 .08 .085 .085 skin head
c 0 .065 .05 0 .052 .12 .036 muzzle head
b 0 .06 .155 .017 horn head
e 0 .022 .09 .035 .018 .042 muzzle jaw
2b .05 .06 .05 .036 muzzle head
2c .05 .17 -.01 .066 .228 -.005 .019 skin head hard`,
  cat: `
e 0 .105 -.005 .086 .08 .08 skin head
e 0 .055 .074 .042 .026 .03 muzzle head:.7,jaw:.3
b 0 .07 .1 .01 horn head
2b .046 .055 .055 .033 skin head
2c .045 .165 0 .07 .232 -.005 .021 skin head hard`,
  fox: `
e 0 .105 -.008 .082 .078 .08 skin head
c 0 .062 .06 0 .046 .14 .03 muzzle head:.8,jaw:.2
b 0 .05 .172 .013 horn head
2b .062 .045 .03 .04 muzzle head
2c .05 .16 -.01 .086 .252 -.01 .025 skin head hard`,
  squirrel: `
e 0 .11 0 .08 .08 .08 skin head
2b .05 .05 .05 .046 muzzle head:.7,jaw:.3
b 0 .06 .09 .026 muzzle head
b 0 .068 .113 .009 horn head
2c .045 .165 -.02 .056 .208 -.02 .018 skin head hard`,
  hippo: `
e 0 .122 -.02 .09 .08 .09 skin head
e 0 .05 .082 .086 .06 .07 muzzle head:.6,jaw:.4
e 0 .004 .07 .076 .032 .062 muzzle jaw
2b .03 .096 .132 .011 muzzle head neg
2b .07 .192 -.02 .019 skin head`,
  frog: `
e 0 .085 .01 .102 .06 .09 skin head
2b .05 .135 .04 .037 skin head
e 0 .034 .03 .092 .036 .082 muzzle jaw`,
  penguin: `
e 0 .11 0 .086 .09 .086 skin head
e 0 .08 .042 .066 .062 .06 muzzle head
c 0 .07 .08 0 .058 .138 .019 horn head hard`,
  whale: `
e 0 .1 .02 .102 .09 .112 skin head
e 0 .038 .042 .092 .042 .092 muzzle jaw
b 0 .19 -.01 .013 skin head neg`,
  kraken: `
e 0 .14 -.02 .09 .112 .095 skin head
e 0 .085 .055 .07 .035 .04 skin head
2c .042 .045 .06 .05 -.07 .07 .015 muzzle jaw
2c .015 .04 .075 .016 -.085 .085 .015 muzzle jaw`,
  blob: `
e 0 .1 0 .102 .1 .1 skin head
e 0 .03 .03 .09 .05 .08 skin head:.5,jaw:.5`,
  alien: `
e 0 .145 -.01 .092 .118 .096 skin head
e 0 .045 .045 .042 .047 .042 skin head:.5,jaw:.5
2c .03 .24 0 .06 .315 .01 .008 skin head
2b .062 .322 .012 .017 horn head`,
  bird: `
e 0 .11 0 .088 .088 .085 skin head
e 0 .09 .05 .076 .07 .042 muzzle head
c 0 .086 .085 0 .055 .108 .015 horn head hard
2c .05 .17 -.01 .076 .228 -.03 .016 skin head hard`,
  dragon: `
e 0 .11 -.02 .076 .076 .09 skin head
c 0 .08 .04 0 .072 .152 .041 skin head
c 0 .036 .04 0 .03 .14 .031 muzzle jaw
2b .021 .1 .183 .009 skin head neg
2b .04 .132 .06 .023 skin head
2c .04 .17 -.04 .062 .232 -.1 .013 horn head hard
b 0 .2 -.06 .019 horn head hard
b 0 .16 -.11 .017 horn head hard`,
};

// Where the eyes sit on each head, and what they are like; every species not listed has a person's eyes.
const eyesOf: Readonly<Partial<Record<Species, Eyes>>> = {
  alien: { brows: false, dark: true, shift: [0.01, 0, -0.004], size: 1.65 },
  ape: { brows: true, dark: false, shift: [0, -0.004, -0.004], size: 1 },
  bird: { brows: false, dark: false, shift: [0.006, 0.012, -0.006], size: 1.45 },
  blob: { brows: false, dark: false, shift: [0, 0.012, 0.012], size: 1.3 },
  block: { brows: false, dark: true, shift: [0.006, 0.02, 0.02], size: 1.1 },
  cat: { brows: false, dark: false, shift: [0.008, 0.002, -0.004], size: 1.3 },
  dog: { brows: true, dark: false, shift: [0.005, 0.012, -0.002], size: 1.1 },
  dragon: { brows: false, dark: false, shift: [0.012, 0.022, -0.01], size: 0.95 },
  fox: { brows: false, dark: false, shift: [0.008, 0.006, -0.004], size: 1.15 },
  frog: { brows: false, dark: false, shift: [0.02, 0.062, -0.035], size: 1.45 },
  hippo: { brows: false, dark: false, shift: [0.012, 0.036, -0.012], size: 0.95 },
  kraken: { brows: false, dark: false, shift: [0.006, 0.008, -0.002], size: 1.2 },
  penguin: { brows: false, dark: false, shift: [0, 0.012, -0.002], size: 0.95 },
  pixel: { brows: false, dark: true, shift: [0.004, 0.02, 0.03], size: 1 },
  robot: { brows: false, dark: true, shift: [0.006, 0.018, 0.026], size: 1.1 },
  squirrel: { brows: false, dark: false, shift: [0.006, 0.01, 0], size: 1.25 },
  whale: { brows: false, dark: false, shift: [0.038, -0.02, -0.02], size: 0.85 },
};
const personEyes: Eyes = { brows: true, dark: false, shift: [0, 0, 0], size: 1.22 };

function bonesOf(word: string): Options["bones"] {
  return word.split(",").map((part) => {
    const [name = "head", weight = "1"] = part.split(":");
    return [name, Number(weight)] as const;
  });
}

function regionOf(word: string): Region {
  const found = regions.find((region) => region === word);
  if (found === undefined) throw new RangeError(`No region is called ${word}.`);
  return found;
}

// One line of a table, sculpted once, or twice mirrored.
function sculpt(line: string, h: (x: number, y: number, z: number) => Vector3, scale: number): Element[] {
  const [code = "", ...words] = line.trim().split(/\s+/);
  const both = code.startsWith("2");
  const kind = both ? code.slice(1) : code;
  const numbers = words.filter((word) => /^-?\.?\d/.test(word)).map(Number);
  const [region = "skin", bones = "head", ...flags] = words.slice(numbers.length);
  const options: Options = {
    bones: bonesOf(bones),
    negative: flags.includes("neg"),
    pass: "head",
    region: regionOf(region),
    stiffness: flags.includes("hard") ? 5 : 3,
  };
  const n = (index: number): number => numbers[index] ?? 0;
  const made = (sign: number): Element => {
    if (kind === "b") return ball(h(n(0) * sign, n(1), n(2)), n(3) * scale, options);
    if (kind === "c")
      return capsule(h(n(0) * sign, n(1), n(2)), h(n(3) * sign, n(4), n(5)), n(6) * scale, options);
    return ellipsoid(h(n(0) * sign, n(1), n(2)), new Vector3(n(3), n(4), n(5)).multiplyScalar(scale), options);
  };
  return both ? [made(1), made(-1)] : [made(1)];
}

export function headOf(frame: Frame, species: Species): HeadPlan {
  const { head, torso, width } = frame.proportions;
  const top = jointAt(frame, "head");
  const neck = jointAt(frame, "neck");
  const h = (x: number, y: number, z: number): Vector3 =>
    top.clone().add(new Vector3(x, y, z).multiplyScalar(head));
  const throat = 0.062 * (width + head) * 0.5;
  const neckBones = (upper: boolean): Options => ({
    bones: upper
      ? [
          ["head", 0.5],
          ["neck", 0.5],
        ]
      : [
          ["neck", 0.8],
          ["chest", 0.2],
        ],
    grow: { muscle: 0.2 },
    pass: "head",
  });
  const elements: Element[] = [
    capsule(neck.clone().add(new Vector3(0, -0.045 * torso, -0.012)), neck.clone().add(new Vector3(0, 0.035 * torso, -0.008)), throat, neckBones(false)),
    capsule(neck.clone().add(new Vector3(0, 0.03 * torso, -0.008)), h(0, 0.02, -0.004), throat, neckBones(true)),
  ];
  const table = tables[species];
  for (const line of (table ?? "").split("\n").filter((row) => row.trim() !== ""))
    elements.push(...sculpt(line, h, head));
  return {
    crown: crownOf(table),
    elements,
    eyes: eyesOf[species] ?? personEyes,
    hard: table === undefined,
    lips: species === "human",
  };
}
