import { Group } from "three";

import { buildBody, type Body, type Seat } from "./body.ts";
import type { Way } from "./poses.ts";
import {
  bitLook,
  copLook,
  formLooks,
  heroLooks,
  thiefLook,
  tuxLook,
  vestLook,
  type Look,
} from "./looks.ts";
import { rigged, type Rigged } from "./heroes/hero.ts";
import { modelOf } from "./heroes/load.ts";
import { asPerson } from "./people-actors.ts";

// Someone on the island: the ten heroes, Bit, the tux, the beat cop and Max's Vests. A hero is a sculpted
// figure (`heroes/`) from the start; anyone else starts as a body built in code and becomes a real person as soon as there is time. The root faces along +z.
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
  // Swaps the built body for a model.
  wear(model: Rigged): void;
}

export const heroCount = heroLooks.length;

function actorOf(
  look: Look,
  name: string,
  dressed: Rigged | null = null,
): Actor {
  const root = new Group();
  root.name = name;
  let model: Rigged | null = dressed;
  if (model !== null) root.add(model.root);
  // The plain body, made only for somebody with nothing better to wear.
  let plain: Body | null = null;
  const body = (): Body => {
    if (plain === null) {
      plain = buildBody(look);
      root.add(plain.root);
    }
    return plain;
  };
  if (model === null) body();
  let riding: Seat = null;
  return {
    hip: () => (model === null ? body().hip : model.hip),
    move(
      pace,
      seconds,
      dt,
      talking = false,
      cheering = false,
      way = "upright",
      air = -1,
    ) {
      if (model === null) body().pose(pace, seconds, talking, riding, way, air);
      else model.update(pace, dt, cheering, riding, way, air);
    },
    root,
    seat(kind) {
      riding = kind;
    },
    wear(next) {
      if (model !== null) root.remove(model.root);
      model = next;
      if (plain !== null) plain.root.visible = false;
      root.add(next.root);
    },
  };
}

// Anyone else with a look of their own (the band, the singer): a person becomes a real person as soon as there is time
// (`people-actors.ts`); anyone else keeps the body built in code.
const human = new Set(["cap", "person", "shades"]);
export const buildLooked = (look: Look, name: string): Actor =>
  human.has(look.face)
    ? asPerson(look, name, actorOf(look, name))
    : actorOf(look, name);
// A hero by number (10 is Bit, the robot).
export const buildActor = (hero: number): Actor => {
  const look = heroLooks[hero] ?? bitLook;
  return actorOf(
    look,
    `hero-${String(hero)}`,
    rigged(modelOf[hero] ?? "bit", look.height),
  );
};
export const buildTux = (): Actor => buildLooked(tuxLook, "tux");
export const buildCop = (): Actor => buildLooked(copLook, "cop");
export const buildVest = (): Actor => buildLooked(vestLook, "vest");
export const buildThief = (): Actor => buildLooked(thiefLook, "thief");
// A statue come to life, for a hero wearing its mask.
export const buildForm = (statue: number): Actor =>
  actorOf(formLooks[statue] ?? vestLook, `form-${String(statue)}`);
export const heightOf = (hero: number): number =>
  (heroLooks[hero] ?? bitLook).height;
