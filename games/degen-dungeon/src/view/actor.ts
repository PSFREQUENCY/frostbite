import { Group, type Vector3 } from "three";

import {
  holdOn,
  reachOut,
  standOn,
  type Hold,
  type Stance,
} from "./holding.ts";
import type { Seat } from "./seat-pose.ts";
import type { Sits } from "./seats.ts";
import type { Way } from "./poses.ts";
import {
  bitLook,
  copLook,
  heroLooks,
  thiefLook,
  tuxLook,
  vestLook,
  type Look,
} from "./looks.ts";
import { rigged, type Rigged } from "./heroes/hero.ts";
import { carved } from "./statues.ts";
import { modelOf } from "./heroes/load.ts";
import { riggedGuest } from "./heroes/guest.ts";
import { guestNamed, heroes } from "../rules/heroes.ts";
import { asPerson } from "./people-actors.ts";

// Someone on the island: the twelve heroes, Bit, the tux, the beat cop and Max's Vests. A hero is a sculpted
// figure (`heroes/`) from the start; anyone else is a real person, there as soon as there is
// time to make them. The root faces along +z.
export interface Actor {
  // Moves the body for a pace (centimetres a tick, 0 standing), the clock and the time since the last frame, and on foot for what it is
  // doing (`poses.ts`) and how far through a jump it is (-1 on the ground).
  move(
    pace: number,
    seconds: number,
    dt: number,
    talking?: boolean,
    cheering?: boolean,
    way?: Way,
    air?: number,
  ): void;
  readonly root: Group;
  // How it rides from now on (null on foot), and how high its hips are above its feet (metres) to sit it on a seat.
  seat(kind: Seat): void;
  hip(): number;
  // Once it is where it goes: its hands (and feet) on what there is to hold there, or a hand out to one place (`holding.ts`).
  hold(on: Hold): void;
  touch(at: Vector3, part: number): void;
  // On a board, a body so many metres tall (`skating.ts`).
  stand(on: Stance, tall: number): void;
  // How far it reaches sitting down, to fit it in a car.
  readonly sits: Sits;
  // Whether it can be seen yet.
  ready(): boolean;
  // Puts a model on, in place of what was there.
  wear(model: Rigged): void;
}

export const heroCount = heroLooks.length;
// How far each hero reaches sitting down (metres, measured off the models): up from the hips, out to a side, and ahead.
const reaches: readonly Sits[] = [
  [1.2, 0.47, 0.86],
  [1.02, 0.78, 0.41],
  [1.19, 0.6, 0.69],
  [2.36, 1.48, 1.6],
  [1.44, 0.62, 1.17],
  [0.99, 0.45, 0.56],
  [0.96, 0.39, 0.53],
  [1.4, 0.64, 0.74],
  [1.33, 0.61, 0.74],
  [1.29, 0.45, 0.57],
  [1, 0.5, 0.62],
  [1.15, 0.5, 0.65],
  [1, 0.38, 0.52],
];

function actorOf(
  look: Look,
  name: string,
  dressed: Rigged | null = null,
  sits: Sits = [1.1, 0.4, 0.65],
): Actor {
  const root = new Group();
  root.name = name;
  let model: Rigged | null = dressed;
  if (model !== null) root.add(model.root);
  let riding: Seat = null;
  return {
    hip: () => model?.hip ?? look.height * 0.5,
    hold(on) {
      if (model?.limbs !== undefined) holdOn(root, model.limbs, on);
    },
    stand(on, tall) {
      if (model?.limbs !== undefined) standOn(root, model.limbs, on, tall);
    },
    touch(at, part) {
      if (model?.limbs !== undefined) reachOut(root, model.limbs, at, part);
    },
    move(pace, ...[, dt, , cheering = false, way = "upright", air = -1]) {
      model?.update(pace, dt, cheering, riding, way, air);
    },
    ready: () => model !== null && (model.ready?.() ?? true),
    root,
    seat(kind) {
      riding = kind;
    },
    sits,
    wear(next) {
      if (model !== null) root.remove(model.root);
      model = next;
      root.add(next.root);
    },
  };
}

// Anyone else, with a look of their own (the band, the singer): a real person (`people-actors.ts`).
export const buildLooked = (look: Look, name: string): Actor =>
  asPerson(look, name, actorOf(look, name));
// The figure a hero has: a guest their own (`heroes/guest.ts`), and everyone else the one sculpted for them.
const figureOf = (hero: number, height: number): Rigged => {
  const who = guestNamed(hero);
  if (who !== null) return riggedGuest(who, height);
  const guests = heroes.slice(0, hero).filter((one) => one.guest).length;
  return rigged(modelOf[hero - guests] ?? "bit", height);
};
// A hero by number (12 is Bit, the robot).
export const buildActor = (hero: number): Actor => {
  const look = heroLooks[hero] ?? bitLook;
  return actorOf(
    look,
    `hero-${String(hero)}`,
    figureOf(hero, look.height),
    reaches[hero],
  );
};
export const buildTux = (): Actor => buildLooked(tuxLook, "tux");
export const buildCop = (): Actor => buildLooked(copLook, "cop");
export const buildVest = (): Actor => buildLooked(vestLook, "vest");
export const buildThief = (): Actor => buildLooked(thiefLook, "thief");
// A statue come to life, for a hero wearing its mask.
export const buildForm = (statue: number): Actor =>
  actorOf(
    vestLook,
    `form-${String(statue)}`,
    rigged("runner", 1.9, (figure) => carved(figure, statue)),
  );
// How tall a hero is to the crown of the head, and how tall they stand, horns, hat and all (metres).
export const crownOf = (hero: number): number =>
  (heroLooks[hero] ?? bitLook).height;
const tops = [
  1.89, 1.33, 1.65, 3.18, 2.19, 1.6, 1.54, 2.14, 2.02, 1.96, 1.93, 1.9, 1.54,
];
export const heightOf = (hero: number): number => tops[hero] ?? 1.75;
