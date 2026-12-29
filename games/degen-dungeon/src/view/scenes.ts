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
import type { Pose, Subject, Vec } from "./camera.ts";
import { fans, speaksTo } from "./fans.ts";
import { type Move, moves } from "./scene-moves.ts";
import { hillAt } from "./hill.ts";
import { standAt } from "./stand.ts";

// The story's scenes, as shots round whoever they are about: the hero, a person at their place, somebody in the crowd, the thief on the
// run, or where the next quest is (`scene-moves.ts` has the moves). What everyone does meanwhile is `staged`:
// the day as it is drawn for a moment of the scene, with the hero, the thief or the crowd somewhere they were or are about to be. The rules' day stands
// still all the while.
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
      return index > 2
        ? state
        : { ...state, done: state.done.filter((id) => id !== "speech") };
    // She is still there to give it back to, and has plenty to say about it.
    case "purse-returned":
      return {
        ...state,
        done: state.done.filter((id) => id !== "purse-returned"),
        talk: "rosa",
      };
    case "wallet-returned":
      return {
        ...state,
        done: state.done.filter((id) => id !== "wallet-returned"),
        talk: "pearl",
      };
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

// When the hero cannot help but cheer: the last shot of a thing well done.
export const cheersIn = (name: SceneName | null, index: number): boolean =>
  (name === "beat" && index === 2) ||
  (name === "dash-over" && index === 1) ||
  (name === "purse-caught" && index === 2) ||
  (name === "trade" && index === 1) ||
  (name === "beach" && index === 2);

// How far up the sash is, at a moment of climbing in.
export const sashAt = (through: number): number => {
  const { index, part } = shotAt("climb-in", through);
  return index === 0 ? smooth(Math.min(1, part * 1.4)) : 1;
};

// Whoever a shot is on: where they are, and the way they face.
export function subjectOf(
  state: DayState,
  hero: Subject,
  on: Move["on"],
  name: SceneName | null,
): Subject {
  const toHero = (x: number, z: number): Subject => ({
    heading: Math.atan2(hero.z - z, hero.x - x),
    x,
    y: hillAt(x, z),
    z,
  });
  if (on === "hero") return hero;
  if (on === "mate")
    return {
      ...hero,
      x: hero.x + Math.sin(hero.heading) * 1.7 - Math.cos(hero.heading) * 0.5,
      z: hero.z - Math.cos(hero.heading) * 1.7 - Math.sin(hero.heading) * 0.5,
    };
  if (on === "thief") {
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
  if (on === "goal") {
    const at = name === "beat" ? beatOf(state)?.at : questAt(state);
    return at === undefined || at === null
      ? hero
      : toHero(at.x / 100, at.z / 100);
  }
  const spot = spotNamed(
    on === "frost" || on.startsWith("fan-") ? "frost" : on,
  );
  if (spot === undefined) return hero;
  if (on === "wallet") return toHero(spot.x / 100, spot.z / 100);
  const { x, z } = standAt(spot);
  const fan = fans.find(({ id }) => id === on);
  // Somebody in the crowd looks up at Frost; Frost speaks to all of them.
  if (fan !== undefined)
    return {
      heading: Math.atan2(z - fan.z, x - fan.x),
      x: fan.x,
      y: hillAt(fan.x, fan.z),
      z: fan.z,
    };
  const seen = toHero(x, z);
  return on === "frost" ? { ...seen, heading: speaksTo } : seen;
}

// One move at a moment of it (0 to 1): the pose, and the face it is on.
export function movePose(
  move: Move,
  { heading, x, y, z }: Subject,
  part: number,
  tall: number,
): { readonly face: Vec; readonly pose: Pose } {
  // Taller or shorter than most, a hero is looked at from higher or lower, and from further off.
  const size = move.on === "hero" ? Math.max(0.8, tall / 1.75) : 1;
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  const t = smooth(part);
  const [a = 0, u = 0, r = 0] = [0, 1, 2].map(
    (axis) => mix(move.from[axis] ?? 0, move.to[axis] ?? 0, t) * size,
  );
  const past = move.past ?? 0;
  return {
    face: [x, y + Math.max(0.6, move.look) * size, z],
    pose: {
      fov: move.fov,
      from: [x + cos * a - sin * r, y + u, z + sin * a + cos * r],
      look: [x + cos * past, y + move.look * size, z + sin * past],
    },
  };
}
// Where a scene's camera would like to be, for where the hero is drawn.
export function scenePose(
  state: DayState,
  hero: Subject,
  name: SceneName,
  through: number,
): { readonly face: Vec; readonly pose: Pose } {
  const { index, part } = shotAt(name, through);
  const move = moves[name][index] ?? moves.next[0];
  if (move === undefined) throw new Error(`no shot in ${name}`);
  return movePose(
    move,
    subjectOf(state, hero, move.on, name),
    part,
    heightOf(state.hero),
  );
}
