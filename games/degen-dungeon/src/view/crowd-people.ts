import { Matrix4, Quaternion, Vector3 } from "three";

import type { MoveName } from "./people/body/moves.ts";
import { people } from "./people/body/people.ts";
import {
  createCompany,
  type Company,
  type Doing,
  type Kind,
} from "./people/crowd/company.ts";
import { close, figureOf, tufts } from "./people/crowd/figures.ts";
import { onBeat } from "./people/crowd/numbers.ts";
import { stepsOf } from "./people/crowd/steps.ts";
import type { PersonId } from "./people/town.ts";

// The opening riot, the Moon Night party and a champion's parade as people (`people/crowd/`): the four townspeople made coarse enough for
// a crowd, each with hair of their own, all of one kind drawn at once, dancing what the gathering calls for on the beat, a row a breath
// behind the row in front. Who stands where is the rules' (`rules/crowd.ts`); this only says how they look.
export type Loud = "parade" | "party" | "riot";
const numbers: Readonly<
  Record<Loud, readonly (readonly [MoveName, MoveName])[]>
> = {
  parade: [
    ["cheer", "waveGlad"],
    ["praise", "hop"],
  ],
  party: [
    ["groove", "swing"],
    ["danceEasy", "danceGlad"],
    ["whirl", "twists"],
  ],
  riot: [
    ["stamp", "cheer"],
    ["jacks", "stamp"],
  ],
};
const still: MoveName = "standEasy";
// How each of the four walks (in the order of the kinds), and what people do stopped on a corner (`walkers.ts`).
export const walks: readonly MoveName[] = [
  "walkEasy",
  "walkSteady",
  "walkLight",
  "walkGlad",
];
const corner: readonly MoveName[] = [
  "answer",
  "laugh",
  "squats",
  "standSteady",
  "danceLight",
];
export const crowdMoves: readonly MoveName[] = [
  ...new Set([
    still,
    ...walks,
    ...corner,
    ...Object.values(numbers).flatMap((pairs) => pairs.flat()),
  ]),
];
// Eight bars or so to a number, at two beats a second.
const numberLasts = 7.2;
const beats = 2;

// What one of them is doing `seconds` in, a row of them `behind` (seconds) the row in front; the frozen hold still.
export function doingOf(
  loud: Loud,
  seconds: number,
  behind: number,
  right: boolean,
  frozen: boolean,
): Doing {
  if (frozen) return { at: 0, move: still };
  const time = Math.max(0, seconds - behind);
  const pairs = numbers[loud];
  const pair = pairs[Math.floor(time / numberLasts) % pairs.length] ?? pairs[0];
  const move = (right ? pair?.[1] : pair?.[0]) ?? still;
  return { at: (time % numberLasts) * onBeat(move, beats), move };
}

const looks: Readonly<
  Record<
    PersonId,
    { readonly skin: string; readonly bottom: string; readonly shoes: string }
  >
> = {
  ama: { bottom: "#3a2a44", shoes: "#2b211b", skin: "#7a4a30" },
  dayo: { bottom: "#2a2f45", shoes: "#e8e4dc", skin: "#5a3424" },
  kojo: { bottom: "#2b3550", shoes: "#3a2418", skin: "#4a2c1e" },
  rosa: { bottom: "#1f4f5a", shoes: "#5a4a40", skin: "#8a5636" },
};
// Each with a silhouette of their own from the shoulders up: Ama's cloud, Dayo's crop with a loose top, Kojo's locs, Rosa's silver cloud.
function kindOf(id: PersonId): Kind {
  const packed = people[id];
  const hair = {
    ama: () => [...close(packed), ...tufts(packed, { many: 70, size: 0.06 })],
    dayo: () => [
      ...close(packed),
      ...tufts(packed, {
        many: 60,
        size: 0.035,
        spread: [0.14, 0.14, 0.14],
        up: 0.05,
      }),
    ],
    kojo: () => [
      ...close(packed),
      ...tufts(packed, {
        long: 5,
        many: 70,
        size: 0.014,
        spread: [0.13, 0.16, 0.13],
        up: 0.02,
      }),
    ],
    rosa: () => [
      ...close(packed, "#b9b4ae"),
      ...tufts(packed, {
        colour: "#c9c4be",
        many: 80,
        size: 0.042,
        spread: [0.15, 0.13, 0.14],
      }),
    ],
  }[id]();
  return {
    figure: figureOf(packed, {
      add: hair,
      cell: 0.065,
      face: 0.028,
      colours: { ...looks[id], top: "#94958f" },
    }),
    packed,
  };
}

const matrix = new Matrix4();
const turn = new Quaternion();
const up = new Vector3(0, 1, 0);
const size = new Vector3();
const at = new Vector3();
export interface Gathered {
  readonly company: Company;
  // One of them: where their feet are, which way they face, a tip (a quaternion) if knocked over, how tall (1 is as made), their top's
  // colour and what they are doing.
  put(
    index: number,
    x: number,
    y: number,
    z: number,
    facing: number,
    tip: Quaternion | null,
    tall: number,
    top: string,
    doing: Doing,
  ): void;
}
// The four kinds, made once and shared by every crowd: the riot and the parties, and the walkers on the pavements.
let kinds: readonly Kind[] | null = null;
const kindsOnce = (): readonly Kind[] => {
  kinds ??= (["ama", "kojo", "dayo", "rosa"] as const)
    .map(kindOf)
    .map((kind) => ({ ...kind, steps: stepsOf(kind.packed, crowdMoves) }));
  return kinds;
};
export function gather(count: number): Gathered {
  const company = createCompany(count, kindsOnce(), crowdMoves);
  return {
    company,
    put(index, x, y, z, facing, tip, tall, top, doing) {
      turn.setFromAxisAngle(up, facing);
      if (tip !== null) turn.premultiply(tip);
      company.put(
        index,
        matrix.compose(at.set(x, y, z), turn, size.set(tall, tall, tall)),
        1,
        doing,
        top,
      );
    },
  };
}
