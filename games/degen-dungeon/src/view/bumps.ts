import { flies, type DayState } from "../rules/types.ts";
import { hash } from "./hash.ts";
import { acts, type ActName } from "./people/body/act-list.ts";
import { lastsOf } from "./people/body/acts.ts";
import type { Doing } from "./people/crowd/company.ts";

// What the street's people do when the hero runs into them. A shoulder caught in passing half turns them; walked into, they go back on
// their heels or stumble on, whichever way they were facing; a running hero knocks most of them down, on the seat of their trousers or on
// their hands and knees, and they get up and dust themselves off. In front of a ride most leap clear in time, and the rest are knocked
// over. Then they go back to what they were doing, from where they were doing it. How each of it goes, joint by joint, is in
// `people/body/tumbles.ts`. Nobody is hurt, and nothing here touches the rules: the street's people are only drawn.
export type BumpKind = "brush" | "dodge" | "fall" | "shove";
export interface Bump {
  readonly at: number;
  readonly kind: BumpKind;
  // The way they go, a unit on the ground (x east, z south).
  readonly x: number;
  readonly z: number;
}
// The hero as the street sees them: where (metres), which way they face (radians: 0 east, a quarter turn south), and how they come.
export interface Mover {
  readonly heading: number;
  // Whether they are going anywhere: nobody is knocked over by a hero who stands still.
  readonly moving: boolean;
  readonly riding: boolean;
  readonly running: boolean;
  readonly x: number;
  readonly z: number;
}
// The hero as the street's people feel them, which is only on the ground: not from a wall or a roof, the sky or the water.
export const moverOf = (
  state: Pick<DayState, "dir" | "gait" | "level" | "ride">,
  x: number,
  z: number,
  heading: number,
): Mover | null =>
  state.level > 0 || state.ride === "boat" || flies(state.ride)
    ? null
    : {
        heading,
        moving: state.dir >= 0 || state.ride !== "foot",
        riding: state.ride !== "foot",
        running: state.gait === 1 && state.dir >= 0,
        x,
        z,
      };

// How near the hero must come: a body's width on foot, a bonnet's length on a ride; and how far to one side of their way is only a shoulder.
const touch = 0.7;
const bonnet = 2.6;
const shoulder = 0.42;

// A reaction for a person at (x, z) with the hero this near, or null while they are clear. `index` keeps each person's own luck.
export function bumpFor(
  mover: Mover,
  x: number,
  z: number,
  index: number,
  seconds: number,
): Bump | null {
  const east = x - mover.x;
  const south = z - mover.z;
  const gap = Math.hypot(east, south);
  if (!mover.moving || gap > (mover.riding ? bonnet : touch)) return null;
  // From the hero outwards, or straight ahead when right on top of them; a dodge goes sideways, clear of the ride's path.
  const ahead = [Math.cos(mover.heading), Math.sin(mover.heading)] as const;
  const [wx, wz] = gap < 0.05 ? ahead : [east / gap, south / gap];
  const luck = hash(index, 5, 11);
  const aside = ahead[0] * south - ahead[1] * east;
  if (!mover.riding) {
    const kind: BumpKind =
      Math.abs(aside) > shoulder
        ? "brush"
        : mover.running && luck < 0.7
          ? "fall"
          : "shove";
    return { at: seconds, kind, x: wx, z: wz };
  }
  if (luck >= 0.7) return { at: seconds, kind: "fall", x: wx, z: wz };
  const side = aside >= 0 ? 1 : -1;
  return {
    at: seconds,
    kind: "dodge",
    x: -ahead[1] * side,
    z: ahead[0] * side,
  };
}

// How far each reaction carries them along the ground by when (seconds, metres): the steps they take in it.
type Way = readonly (readonly [number, number])[];
const leaps: Way = [
  [0.1, 0.06],
  [0.28, 0.95],
  [0.46, 1.6],
  [0.72, 1.85],
];
const brushes: Way = [
  [0.12, 0.1],
  [0.34, 0.26],
  [0.7, 0.3],
];
const ways: Readonly<Partial<Record<ActName, Way>>> = {
  brushL: brushes,
  brushR: brushes,
  fallBack: [
    [0.1, 0.1],
    [0.28, 0.4],
    [0.47, 0.68],
    [0.68, 0.86],
    [0.95, 0.94],
  ],
  fallOn: [
    [0.1, 0.1],
    [0.27, 0.55],
    [0.45, 0.95],
    [0.62, 1.22],
    [0.82, 1.45],
    [1.1, 1.52],
  ],
  leapL: leaps,
  leapR: leaps,
  reelBack: [
    [0.1, 0.1],
    [0.27, 0.42],
    [0.48, 0.72],
    [0.7, 0.9],
    [0.95, 0.95],
  ],
  reelOn: [
    [0.1, 0.1],
    [0.28, 0.55],
    [0.48, 1.08],
    [0.68, 1.45],
    [0.95, 1.6],
  ],
};
export function gone(move: ActName, seconds: number): number {
  let [from, far] = [0, 0];
  for (const [at, to] of ways[move] ?? []) {
    if (seconds < at)
      return far + (to - far) * (Math.max(0, seconds - from) / (at - from));
    [from, far] = [at, to];
  }
  return far;
}

// A reaction as a person has it: which movement, and the way they face through it (radians, 0 south, a quarter turn east), for the front of
// them, the back, or a side is what was hit.
export function reactionOf(
  bump: Bump,
  facing: number,
): { readonly lasts: number; readonly move: ActName; readonly turn: number } {
  const ahead = Math.sin(facing) * bump.x + Math.cos(facing) * bump.z;
  const left = Math.cos(facing) * bump.x - Math.sin(facing) * bump.z;
  const along = Math.atan2(bump.x, bump.z);
  const made = (move: ActName, turn: number) => ({
    lasts: lastsOf(acts[move]),
    move,
    turn,
  });
  switch (bump.kind) {
    // Pushed to their right, it was the left shoulder.
    case "brush":
      return made(left < 0 ? "brushL" : "brushR", facing);
    case "dodge":
      return left >= 0
        ? made("leapL", along - Math.PI / 2)
        : made("leapR", along + Math.PI / 2);
    case "fall":
      return ahead >= 0
        ? made("fallOn", along)
        : made("fallBack", along + Math.PI);
    case "shove":
      return ahead >= 0
        ? made("reelOn", along)
        : made("reelBack", along + Math.PI);
  }
}

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
// How far whoever falls is down, `seconds` in (0 to 1), for what they were holding up.
export const fallen = (seconds: number): number =>
  smooth(seconds / 0.7) - smooth((seconds - 2.8) / 0.8);

// Somebody of the street: where they are, which way they face, and what they are doing.
export interface Going {
  readonly doing: Doing;
  readonly turn: number;
  readonly x: number;
  readonly z: number;
}
export interface Bumps {
  // How far behind the clock somebody who gets about is, for the time they have spent on the ground (seconds).
  late(index: number, seconds: number): number;
  // Somebody as they are drawn just now. `roams`: they walk on from where they got up, where others step back to their place.
  place(
    index: number,
    going: Going,
    seconds: number,
    hero: Mover | null,
    roams: boolean,
  ): Going;
}
interface Hit {
  readonly bump: Bump;
  readonly lasts: number;
  readonly move: ActName;
  readonly turn: number;
}
const turned = (from: number, to: number, much: number): number =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * much;
// How long they take to get back to their place, or into their stride (seconds).
const homeward = 1.3;

// Each of `people` with their own reaction to the hero, and nothing more till they are back to themselves.
export function createBumps(people: number): Bumps {
  const hits: (Hit | null)[] = Array.from({ length: people }, () => null);
  const behind = Array.from({ length: people }, () => 0);
  return {
    late(index, seconds) {
      const hit = hits[index] ?? null;
      const lag = behind[index] ?? 0;
      return hit === null
        ? lag
        : lag + Math.min(hit.lasts, Math.max(0, seconds - hit.bump.at));
    },
    place(index, going, seconds, hero, roams) {
      let hit = hits[index] ?? null;
      const { doing, turn, x, z } = going;
      if (hit !== null) {
        const over = seconds - hit.bump.at - hit.lasts;
        if (over >= homeward || seconds < hit.bump.at) {
          if (over > 0) behind[index] = (behind[index] ?? 0) + hit.lasts;
          hit = null;
        }
      }
      if (hit === null && hero !== null) {
        const bump = bumpFor(hero, x, z, index, seconds);
        if (bump !== null) hit = { bump, ...reactionOf(bump, turn) };
      }
      hits[index] = hit;
      if (hit === null) return going;
      const { bump, lasts, move } = hit;
      const t = seconds - bump.at;
      const out = gone(move, t);
      if (t < lasts)
        return {
          doing: {
            at: t,
            move,
            was: { ...doing, much: 1 - smooth(t / 0.12) },
          },
          turn: turned(turn, hit.turn, smooth(t / 0.18)),
          x: x + bump.x * out,
          z: z + bump.z * out,
        };
      // Up, and on their way: back to where they stood, turned to it as they go, or on along their own.
      const back = (t - lasts) / homeward;
      const left = out * (1 - smooth(back));
      const homes = Math.atan2(-bump.x, -bump.z);
      return {
        doing: roams
          ? { ...doing, was: { at: lasts, move, much: 1 - smooth(back * 4) } }
          : {
              at: (t - lasts) * 1.1,
              move: "walkEasy",
              was: { ...doing, much: smooth(back * 4 - 3) },
            },
        turn: roams
          ? turned(hit.turn, turn, smooth(back * 3))
          : back < 0.7
            ? turned(hit.turn, homes, smooth(back * 3))
            : turned(homes, turn, smooth((back - 0.7) / 0.3)),
        x: x + bump.x * left,
        z: z + bump.z * left,
      };
    },
  };
}
