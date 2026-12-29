import {
  AdditiveBlending,
  ConeGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from "three";

import {
  beamupOf,
  beams,
  invading,
  saucerOpen,
  visiting,
} from "../rules/invasion.ts";
import type { DayState } from "../rules/types.ts";
import { saucerPad } from "../rules/world.ts";
import { aboardFloor } from "../rules/constants.ts";
import { doingOf, gather, type Gathered } from "./crowd-people.ts";
import { one } from "./kit/kit.ts";
import { buildMothership, deckHeight } from "./saucer-deck.ts";

// The saucers over the island from the mania on: four great walk-in saucers come down to hang over their street crossings, each with a
// beam of light to a glowing ring on the ground (where to stand, to be carried up to its deck: `saucer-deck.ts`); in the mania's alarm eight more circle high above, and lift away when it is over. Up every
// beam, one after another, townspeople float slowly into the saucer, turning as they go (a hero who stands in one rises too, `lift.ts`).
// Each hovering saucer flies home once the hero has been aboard it today. Once the visitors leave the hero a saucer of their own, it
// stands on its lawn in the Old Floe until it is flown.
export interface Saucers {
  readonly root: Group;
  show(state: DayState, seconds: number, away: boolean): void;
}

// The beam reaches from the street to the walk-in saucer's belly (`saucer-deck.ts`).
const hover = deckHeight - 3;
const flyers = 8;
const centre = 180;
const arrive = 4;

const glow = (color: string, opacity = 1): MeshBasicMaterial =>
  new MeshBasicMaterial({
    blending: AdditiveBlending,
    color,
    depthWrite: false,
    opacity,
    side: DoubleSide,
    transparent: opacity < 1,
  });

// One saucer of the fleet, modelled (`kit/`), somebody at its wheel.
export const buildSaucer = (): Group => one("saucer");

const coats = ["#ff9a3c", "#6aa8ff", "#3fae6b", "#ff5d8f"] as const;
// How long one townsperson takes to float up a beam (seconds).
export const floatTime = 6;

export function buildSaucers(): Saucers {
  const root = new Group();
  root.name = "saucers";
  root.visible = false;
  const ships = beams.map(() => buildMothership());
  const hovering = ships.map((ship) => ship.root);
  const rays = beams.map(() => {
    const ray = new Mesh(
      new ConeGeometry(3.4, hover, 28, 1, true),
      glow("#aef9ff", 0.26),
    );
    const ring = new Mesh(new RingGeometry(2.6, 3.2, 40), glow("#5beac6", 0.8));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06 - hover / 2;
    ray.add(ring);
    return ray;
  });
  // Those floating up the beams are the city's own people, made the first time a beam is down.
  const risers = new Group();
  risers.name = "beamed";
  let people: Gathered | null = null;
  const flying = Array.from({ length: flyers }, () => buildSaucer());
  // The saucer the visitors leave the hero, parked on its lawn until it is flown.
  const parked = buildSaucer();
  parked.scale.setScalar(0.42);
  root.add(...hovering, ...rays, risers, ...flying, parked);
  let came = -1;
  let went = -1;
  // When each hovering saucer was first seen visited, to lift it away.
  const gone = hovering.map(() => -1);
  return {
    root,
    show(state, seconds, away) {
      const today = visiting(state);
      const on = invading(state);
      parked.visible = !away && saucerOpen(state) && state.ride !== "saucer";
      parked.position.set(
        saucerPad.x / 100,
        0.32 + Math.sin(seconds * 1.6) * 0.06,
        saucerPad.z / 100,
      );
      parked.rotation.y = seconds * 0.8;
      if (!today) {
        came = -1;
        went = -1;
        gone.fill(-1);
      } else if (came < 0) came = seconds;
      if (today && !on && went < 0) went = seconds;
      const leaving = went < 0 ? 0 : seconds - went;
      root.visible = !away;
      for (const saucer of [...hovering, ...rays, risers, ...flying])
        saucer.visible = today;
      if (!today || away) return;
      const drop = Math.max(0, 1 - (seconds - Math.max(0, came)) / arrive);
      hovering.forEach((saucer, index) => {
        const beam = beams[index] ?? { x: 0, z: 0 };
        const visited = state.done.includes(beamupOf(index));
        if (!visited) gone[index] = -1;
        else if ((gone[index] ?? -1) < 0) gone[index] = seconds;
        const off = visited ? seconds - (gone[index] ?? seconds) : 0;
        const lift = off * off * 5 + drop * drop * 90;
        saucer.visible = off < 8;
        // Level and steady while it waits, so its deck can be walked; it bobs only once it flies home.
        saucer.position.set(beam.x / 100, deckHeight + lift, beam.z / 100);
        const aboard =
          state.floor === aboardFloor &&
          Math.hypot(state.x - beam.x, state.z - beam.z) < 1_400;
        ships[index]?.animate(
          seconds,
          aboard
            ? { x: (state.x - beam.x) / 100, z: (state.z - beam.z) / 100 }
            : null,
        );
        const ray = rays[index];
        if (ray === undefined) return;
        ray.visible = !visited && drop === 0;
        ray.position.set(beam.x / 100, hover / 2, beam.z / 100);
        ray.material.opacity = 0.22 + Math.sin(seconds * 7 + index) * 0.06;
        // A townsperson floats up the beam, slowly at first, turning, and shrinks into the saucer's belly at the top.
        if (people === null) {
          people = gather(beams.length);
          risers.add(people.company.group);
        }
        const part = ((seconds + index * 1.7) % floatTime) / floatTime;
        people.put(
          index,
          beam.x / 100 + Math.sin(seconds * 2 + index) * 0.4,
          part * part * (hover - 3),
          beam.z / 100 + Math.cos(seconds * 2 + index) * 0.4,
          seconds * 1.6,
          null,
          ray.visible ? Math.max(0.01, Math.min(1, (1 - part) * 5)) : 0.001,
          coats[index % coats.length] ?? "#ffd166",
          doingOf("party", seconds, index, index % 2 === 1, false),
        );
      });
      people?.company.settle();
      // The fleet circling overhead is the alarm's: it lifts away once the alarm is over, and visitors come without it.
      const fleet = leaving * leaving * 5 + drop * drop * 90;
      for (const saucer of flying)
        saucer.visible = on || (went >= 0 && leaving < 8 && came < went);
      flying.forEach((saucer, index) => {
        const angle =
          seconds * 0.07 * (index % 2 === 0 ? 1 : -1) +
          (index / flyers) * Math.PI * 2;
        const radius = 70 + (index % 3) * 35;
        saucer.position.set(
          centre + Math.cos(angle) * radius,
          48 + (index % 4) * 8 + fleet,
          centre + Math.sin(angle) * radius,
        );
        saucer.rotation.set(Math.sin(seconds + index) * 0.12, seconds * 1.2, 0);
      });
    },
  };
}
