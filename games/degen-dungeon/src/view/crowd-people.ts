import {
  DataTexture,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";

import type { ActName } from "./people/body/act-list.ts";
import type { MoveName } from "./people/body/moves.ts";
import { figureFor } from "./crowd-looks.ts";
import {
  creatures,
  folk,
  isPerson,
  kindOfWho,
  share,
  type FolkId,
} from "./folk.ts";
import { personOf } from "./people/body/people.ts";
import {
  createCompany,
  type Company,
  type Doing,
  type Kind,
} from "./people/crowd/company.ts";
import { onBeat } from "./people/crowd/numbers.ts";
import { stepsOf, type Step, type Steps } from "./people/crowd/steps.ts";
import type { PersonId } from "./people/town.ts";

// The opening riot, the Moon Night party and a champion's parade as people (`people/crowd/`): the city's folk (`folk.ts`) made coarse enough for
// a crowd (`crowd-looks.ts`), all of one kind drawn at once, dancing what the gathering calls for on the beat, a row a breath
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
// The ways of walking, shared out by who someone is, and what people do stopped on a corner (`walkers.ts`).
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
// And what happens to them, and what they hold and ride (`people/body/act-list.ts`).
const handmade: readonly ActName[] = [
  "brushL",
  "brushR",
  "fallBack",
  "fallOn",
  "glide",
  "hoist",
  "leapL",
  "leapR",
  "push",
  "reelBack",
  "reelOn",
];
export const crowdMoves: readonly Step[] = [
  ...new Set([
    still,
    ...walks,
    ...corner,
    ...Object.values(numbers).flatMap((pairs) => pairs.flat()),
    ...handmade,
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

const matrix = new Matrix4();
const turn = new Quaternion();
const up = new Vector3(0, 1, 0);
const size = new Vector3();
const at = new Vector3();
export interface Gathered {
  readonly company: Pick<Company, "group" | "light">;
  // One more of them this frame: who they are (`folk.ts` says what kind), where their feet are, which way they face, how tall (1 is as made), their top's colour and what they are doing. Whether they are drawn: past what there is room for, nobody is.
  add(
    who: number,
    x: number,
    y: number,
    z: number,
    facing: number,
    tall: number,
    top: string,
    doing: Doing,
    // Square to a slope they are riding, not upright.
    tilt?: Quaternion,
  ): boolean;
  // Where a hand of whoever was added last is (metres, in the city), for what they carry.
  hand(side: "L" | "R", out: Vector3): Vector3;
  // Draws everyone added since the last time.
  settle(): void;
}
const foot = new Matrix4();
// (An alpha map is read by its green, so the light's own fall-off is drawn in grey.)
const footMap = ((): DataTexture => {
  const side = 32;
  const data = new Uint8Array(side * side * 4).fill(255);
  for (let k = 0; k < side * side; k += 1) {
    const out =
      Math.hypot(
        (k % side) + 0.5 - side / 2,
        Math.floor(k / side) + 0.5 - side / 2,
      ) /
      (side / 2);
    data[k * 4 + 1] = Math.round(255 * Math.max(0, 1 - out) ** 1.6);
  }
  const map = new DataTexture(data, side, side);
  map.needsUpdate = true;
  return map;
})();
// The kinds, made once and shared by every crowd: the riot and the parties, and the walkers on the pavements; and once more four times as
// fine, for the few right in front of the camera. Creatures move as whoever's build they go about in does.
// They are made one at a time, one a frame, so a street full of them never stalls the picture; till one is made, nobody of that kind is out.
type Made = Omit<Kind, "most">;
interface Making {
  readonly cell: number;
  readonly face: number;
  readonly made: (Made | undefined)[];
}
const plain: Making = { cell: 0.05, face: 0.022, made: [] };
const finer: Making = { cell: 0.024, face: 0.011, made: [] };
const written = new Map<PersonId, Steps>();
const stepsFor = (id: FolkId): Steps => {
  const whose = isPerson(id) ? id : creatures[id].like;
  const known = written.get(whose) ?? stepsOf(personOf(whose), crowdMoves);
  written.set(whose, known);
  return known;
};
function makeOne({ cell, face, made }: Making): boolean {
  const id = folk[made.length];
  if (id === undefined) return false;
  made.push({ ...figureFor(id, cell, face), steps: stepsFor(id) });
  return true;
}
// How many of each kind are drawn fine, and how near they have to be (metres).
const fineEach = 3;
const fineWithin = 9;
export function gather(count: number, eye?: Vector3): Gathered {
  // Room for twice its share of each kind, for they are not spread evenly, and for one of the rarest.
  const most = folk.map((id) =>
    Math.min(count, Math.ceil((count * 2 * share[id]) / 100) + 1),
  );
  const company = createCompany(
    folk.map(() => null),
    crowdMoves,
  );
  const fine =
    eye === undefined
      ? null
      : createCompany(
          folk.map(() => null),
          crowdMoves,
        );
  const bring = (): void => {
    if (!makeOne(plain) && fine !== null) makeOne(finer);
    plain.made.forEach((kind, k) => {
      if (kind !== undefined && company.room(k) === 0)
        company.bring(k, { ...kind, most: most[k] ?? 1 });
    });
    if (fine !== null)
      finer.made.forEach((kind, k) => {
        if (kind !== undefined && fine.room(k) === 0)
          fine.bring(k, { ...kind, most: fineEach });
      });
  };
  bring();
  const group = new Group();
  group.name = "folk";
  group.add(company.group);
  if (fine !== null) group.add(fine.group);
  const near = folk.map(() => 0);
  const far = folk.map(() => 0);
  let stood = 0;
  let last: { readonly doing: Doing; readonly kind: number } | null = null;
  // Under each of them, the soft dark their feet stand in.
  const feet = new InstancedMesh(
    new PlaneGeometry(0.95, 0.95).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      alphaMap: footMap,
      color: "#000000",
      depthWrite: false,
      opacity: 0.5,
      transparent: true,
    }),
    count,
  );
  feet.name = "crowd-feet";
  feet.frustumCulled = false;
  feet.renderOrder = 1;
  group.add(feet);
  return {
    add(who, x, y, z, facing, tall, top, doing, tilt) {
      if (stood >= count) return false;
      const kind = kindOfWho(who);
      const id = folk[kind] ?? "ama";
      const [wide, high] = isPerson(id) ? [1, 1] : creatures[id].size;
      const close =
        fine !== null &&
        eye !== undefined &&
        (near[kind] ?? 0) < fine.room(kind) &&
        Math.hypot(x - eye.x, z - eye.z) < fineWithin;
      const slots = close ? near : far;
      const slot = slots[kind] ?? 0;
      if (!close && slot >= company.room(kind)) return false;
      turn.setFromAxisAngle(up, facing);
      if (tilt !== undefined) turn.premultiply(tilt);
      matrix.compose(
        at.set(x, y, z),
        turn,
        size.set(tall * wide, tall * high, tall * wide),
      );
      (close ? fine : company)?.put(kind, slot, matrix, 1, doing, top);
      last = { doing, kind };
      slots[kind] = slot + 1;
      feet.setMatrixAt(stood, foot.makeTranslation(x, y + 0.015, z));
      stood += 1;
      return true;
    },
    company: { group, light: company.light },
    hand: (side, out) =>
      last === null
        ? out.copy(at)
        : company.hand(last.kind, last.doing, side, out).applyMatrix4(matrix),
    settle() {
      bring();
      for (const [some, slots] of [
        [company, far],
        [fine, near],
      ] as const) {
        some?.show(slots);
        some?.settle();
        slots.fill(0);
      }
      feet.count = stood;
      feet.instanceMatrix.needsUpdate = true;
      stood = 0;
    },
  };
}
