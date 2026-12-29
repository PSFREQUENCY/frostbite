import type { Object3D } from "three";

import { questAt } from "../quest.ts";
import { inFlat, type Flat } from "../rules/flats.ts";
import { units } from "../rules/move.ts";
import { spotNamed } from "../rules/places.ts";
import { beatOf } from "../rules/story.ts";
import { thiefStart } from "../rules/errands.ts";
import type { DayState, Point } from "../rules/types.ts";
import { shotAt, type SceneName } from "../script/scenes.ts";
import { heightOf } from "./actor.ts";
import type { Pose, Subject } from "./camera.ts";
import { hillAt } from "./hill.ts";
import { standAt } from "./stand.ts";

// The story's scenes, as shots round whoever they are about: the hero, a person at their place, the thief on the run, or where the next
// quest is. A shot is a move of the camera in that one's own frame (metres ahead of them, up, and to their right, where ahead of anyone
// but the hero and the thief is toward the hero), looking at a height on them (or a little ahead of them), through a lens. What everyone does meanwhile is `staged`:
// the day as it is drawn for a moment of the scene, with the hero, the thief or the crowd somewhere they were or are about to be. The rules' day stands
// still all the while.
type On = "goal" | "hero" | "thief" | (string & {});
type At = readonly [ahead: number, up: number, right: number];
interface Move {
  readonly fov: number;
  readonly from: At;
  // How high on them the camera looks, and how far ahead of them.
  readonly look: number;
  readonly past?: number;
  readonly on: On;
  readonly to: At;
}
const shot = (
  on: On,
  from: At,
  to: At,
  look: number,
  fov: number,
  past = 0,
): Move => ({ fov, from, look, on, past, to });
// A face, filling the frame, the camera creeping in; and two together, from the side.
const face = (on: On, side = 1): Move =>
  shot(on, [2.5, 1.65, 0.9 * side], [2.1, 1.6, 0.6 * side], 1.5, 32);
const pair = (on: On, side = 1): Move =>
  shot(on, [1.4, 1.7, 4 * side], [0.6, 1.5, 3.2 * side], 1.25, 36, 0.8);
const round = (on: On, side = 1): Move =>
  shot(on, [3.6, 1.2, 2.4 * side], [1, 2.6, 5.4 * side], 1.1, 42);
const low = (on: On): Move => shot(on, [5, 0.5, 1.6], [3.4, 0.6, 1.2], 1.1, 44);

export const moves: Readonly<Record<SceneName, readonly Move[]>> = {
  beach: [
    shot("hero", [-3, 1.8, 1], [-5, 2.6, 1.4], 1.4, 55, 14),
    face("hero"),
    shot("hero", [5, 1.4, 2], [15, 8, 6], 1.2, 50),
  ],
  // Whoever was waiting stands to the left of what it was about, the hero facing them: from beyond them, all of it in the frame.
  beat: [
    shot("goal", [1.5, 1.9, -5.2], [1.3, 1.7, -4.3], 1.1, 44, 1.2),
    face("hero", -1),
    round("hero"),
  ],
  "climb-in": [
    shot("hero", [-4.4, 1.9, 2.2], [-3.4, 1.8, 1.4], 1.3, 42),
    shot("hero", [3.4, 1.5, 1.2], [3.1, 1.5, 0.7], 1, 58),
  ],
  "dash-off": [
    low("hero"),
    shot("hero", [-2.4, 1.7, 0.7], [-3.4, 2.4, 1], 1.4, 55, 10),
  ],
  "dash-over": [low("hero"), round("hero", -1)],
  "gig-done": [pair("hero"), face("hero")],
  "gig-on": [pair("hero", -1), low("hero")],
  joined: [face("mate"), round("hero")],
  next: [shot("goal", [17, 11, 7], [8.5, 3.8, 3], 1.2, 48)],
  paper: [
    shot("hero", [1.5, 1.5, 0.5], [1.1, 1.35, 0.3], 1, 34),
    face("hero", -1),
  ],
  "purse-caught": [
    shot("thief", [4.6, 0.9, 1.3], [3.6, 1.1, 1.1], 1.2, 44),
    pair("hero"),
    round("hero"),
  ],
  "purse-returned": [face("rosa"), pair("rosa")],
  "ride-done": [low("hero"), round("hero")],
  "ride-on": [
    shot("hero", [4, 0.6, 2.6], [5.5, 0.8, 3.4], 1.4, 50),
    round("hero", -1),
  ],
  sleep: [
    shot("hero", [2.6, 1.5, 1.2], [3, 2, 1.6], 1, 44),
    shot("hero", [3, 2.2, 1.6], [4.4, 3.4, 2.4], 0.8, 50),
  ],
  snatch: [
    face("rosa"),
    shot("rosa", [3.4, 1.3, -2.6], [3, 1.2, -2.2], 1.2, 42),
    shot("thief", [5.2, 0.7, 1.4], [4, 0.9, 1.1], 1.1, 46),
    face("rosa", -1),
  ],
  speech: [
    shot("frost", [30, 8, -5], [14, 3.6, -3], 1.8, 42),
    face("frost"),
    shot("frost", [-2.6, 3.1, 1.2], [-3.4, 3.6, -1], 1.6, 52, 14),
    face("hero"),
  ],
  "speech-done": [
    shot("frost", [-3, 4, 2], [-4, 6, -2], 1.2, 55, 16),
    face("frost", -1),
    shot("wallet", [3, 1.4, 1], [1.7, 0.7, 0.5], 0.05, 40),
  ],
  trade: [face("hero"), round("hero", -1)],
  tunnel: [
    low("hero"),
    shot("hero", [2.6, 1.5, 0.8], [3.4, 1.7, 1], 1.4, 50, -6),
    shot("hero", [-3, 1.8, 0.8], [-4, 2, 0.4], 1.4, 58, 12),
  ],
  "wallet-found": [
    shot("hero", [1.6, 1.3, 0.6], [1.2, 1.2, 0.4], 0.95, 36),
    face("hero", -1),
  ],
  "wallet-returned": [face("pearl"), face("pearl", -1)],
};

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (t: number): number => t * t * (3 - 2 * t);
const between = (a: Point, b: Point, t: number): Point => ({
  x: Math.round(mix(a.x, b.x, t)),
  z: Math.round(mix(a.z, b.z, t)),
});
// A step or so the way the hero faces, in cm.
const ahead = (state: DayState, far: number): Point => {
  const [east, south] = units[state.facing] ?? units[0];
  return {
    x: state.x + Math.round((east * far) / 1_024),
    z: state.z + Math.round((south * far) / 1_024),
  };
};

// The heading straight in from a flat's window.
const intoFlat = ({ east, south }: Flat): number =>
  east > 0 ? 0 : south > 0 ? 4 : east < 0 ? 8 : 12;

// The day as it is drawn at a moment of a scene.
export function staged(
  state: DayState,
  name: SceneName,
  through: number,
): DayState {
  const { index, part } = shotAt(name, through);
  switch (name) {
    // What it was about is still there to be looked at, and whoever it was for still talking.
    case "beat":
      return { ...state, beat: Math.max(0, state.beat - 1), talk: "beat" };
    case "speech-done":
      return index > 1
        ? state
        : { ...state, done: state.done.filter((id) => id !== "speech") };
    // He tugs it off her arm and is away down the street.
    case "snatch": {
      const door = spotNamed("rosa") ?? thiefStart;
      const beside = { x: door.x + 330, z: door.z - 60 };
      return {
        ...state,
        thief:
          index === 0
            ? null
            : index === 1
              ? between(thiefStart, beside, Math.min(1, part * 1.6))
              : between(
                  thiefStart,
                  { x: thiefStart.x + 1_300, z: thiefStart.z + 60 },
                  index === 2 ? part : 1,
                ),
      };
    }
    // Hard on his heels, a hand on his hood, and off he goes without it.
    case "purse-caught": {
      const caught = ahead(state, 110);
      return index === 0
        ? {
            ...state,
            ...ahead(state, -420 * (1 - part)),
            dir: state.facing,
            gait: 1,
            thief: ahead(state, 200 - 420 * (1 - part) + 90),
          }
        : {
            ...state,
            thief:
              index === 1
                ? caught
                : between(caught, ahead(state, 1_500), smooth(part)),
          };
    }
    // Out on the wall as the sash goes up, then over the sill and down onto the floor.
    case "climb-in": {
      const { flat } = state;
      if (flat === null) return state;
      return index === 0
        ? { ...state, ...flat.out, flat: null, floor: 0, level: flat.level }
        : {
            ...state,
            ...inFlat(flat, 0, Math.round(20 + 170 * smooth(part))),
            dir: part < 0.85 ? intoFlat(flat) : -1,
            gait: part < 0.4 ? 2 : 0,
          };
    }
    default:
      return state;
  }
}

// A scene has its own way of saying where to look: no beacon (but over the next quest), no arrows, no speech bubbles.
export function hush(scene: Object3D, name: SceneName | null): void {
  for (const one of scene.children) {
    if (name === null) break;
    if (one.name === "way-arrows") one.visible = false;
    for (const part of one.children)
      if (
        part.name === "bubbles" ||
        part.name === "beat" ||
        (part.name === "beacon" && name !== "next")
      )
        part.visible = false;
  }
}

// How far up the sash is, at a moment of climbing in.
export const sashAt = (through: number): number => {
  const { index, part } = shotAt("climb-in", through);
  return index === 0 ? smooth(Math.min(1, part * 1.4)) : 1;
};

// Where a scene's camera is, for where the hero is drawn.
export function scenePose(
  state: DayState,
  hero: Subject,
  name: SceneName,
  through: number,
): Pose {
  const { index, part } = shotAt(name, through);
  const move = moves[name][index] ?? face("hero");
  const toHero = (x: number, z: number): Subject => ({
    heading: Math.atan2(hero.z - z, hero.x - x),
    x,
    y: hillAt(x, z),
    z,
  });
  const find = (): Subject => {
    if (move.on === "hero") return hero;
    if (move.on === "mate")
      return {
        ...hero,
        x: hero.x + Math.sin(hero.heading) * 1.7 - Math.cos(hero.heading) * 0.5,
        z: hero.z - Math.cos(hero.heading) * 1.7 - Math.sin(hero.heading) * 0.5,
      };
    if (move.on === "thief") {
      const { thief } = state;
      return thief === null
        ? hero
        : {
            heading: name === "snatch" ? 0 : hero.heading,
            x: thief.x / 100,
            y: 0,
            z: thief.z / 100,
          };
    }
    if (move.on === "goal") {
      const at = name === "beat" ? beatOf(state)?.at : questAt(state);
      return at === undefined || at === null
        ? hero
        : toHero(at.x / 100, at.z / 100);
    }
    const spot = spotNamed(move.on);
    if (spot === undefined) return hero;
    if (move.on === "wallet") return toHero(spot.x / 100, spot.z / 100);
    const { x, z } = standAt(spot);
    const seen = toHero(x, z);
    // Frost speaks to the whole street, east of the steps.
    return move.on === "frost" ? { ...seen, heading: -0.25 } : seen;
  };
  const { heading, x, y, z } = find();
  // Taller or shorter than most, a hero is looked at from higher or lower, and from further off.
  const size =
    move.on === "hero" ? Math.max(0.8, heightOf(state.hero) / 1.75) : 1;
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  const t = smooth(part);
  const [front, up, right] = [0, 1, 2].map(
    (axis) => mix(move.from[axis] ?? 0, move.to[axis] ?? 0, t) * size,
  );
  const [a, u, r] = [front ?? 0, up ?? 0, right ?? 0];
  const past = move.past ?? 0;
  return {
    fov: move.fov,
    from: [x + cos * a - sin * r, y + u, z + sin * a + cos * r],
    look: [x + cos * past, y + move.look * size, z + sin * past],
  };
}
