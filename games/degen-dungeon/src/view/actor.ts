import { Group } from "three";

import type { Seat } from "./seat-pose.ts";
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
import { asPerson } from "./people-actors.ts";

// Someone on the island: the ten heroes, Bit, the tux, the beat cop and Max's Vests. A hero is a sculpted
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
  // Puts a model on, in place of what was there.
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
  let riding: Seat = null;
  return {
    hip: () => model?.hip ?? look.height * 0.5,
    move(pace, ...[, dt, , cheering = false, way = "upright", air = -1]) {
      model?.update(pace, dt, cheering, riding, way, air);
    },
    root,
    seat(kind) {
      riding = kind;
    },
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
  actorOf(
    vestLook,
    `form-${String(statue)}`,
    rigged("runner", 1.9, (figure) => carved(figure, statue)),
  );
export const heightOf = (hero: number): number =>
  (heroLooks[hero] ?? bitLook).height;
