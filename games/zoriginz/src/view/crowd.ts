import { Group, Vector3 } from "three";

import { moodOf, type Mood } from "../agents/speech.ts";
import { hash } from "../rules/noise.ts";
import { living } from "../rules/settlements.ts";
import {
  works,
  type Person,
  type Role,
  type Settlement,
} from "../rules/types.ts";
import { createBody, type Body } from "./body/build.ts";
import type { Expression } from "./body/faces.ts";
import { lookOf } from "./body/look.ts";
import { createAnimator, type Animator } from "./body/motion.ts";
import type { PoseName } from "./body/poses.ts";
import { workSpot } from "./space.ts";

// The people of the place the wanderer is in, alive in the scene: each has a home by their work (the smith at the forge, the keeper
// at the shrine, the children round the well), goes about it in their craft's way, wanders to a neighbour or the well and back, turns
// to look at the wanderer when they come near, stops and faces them when spoken to, and answers a deed with their body and face.
export interface Soul {
  readonly body: Body;
  readonly id: number;
  readonly position: Vector3;
}

export interface Reaction {
  readonly id: number;
  readonly pose: PoseName | null;
  readonly until: number;
}

export interface Crowd {
  readonly group: Group;
  readonly souls: () => readonly Soul[];
  // Makes the scene's people match the place's living (up to twelve), each by their home.
  sync(
    seed: number,
    place: Settlement | undefined,
    week: number,
    doors: ReadonlyMap<number, { readonly x: number; readonly z: number }>,
    cx: number,
    cy: number,
  ): void;
  update(
    dt: number,
    time: number,
    near: { readonly camera: Vector3; readonly wanderer: Vector3 },
    selected: number | null,
    reaction: Reaction | null,
    speaking: boolean,
    ground: (x: number, z: number) => number,
  ): void;
}

interface Living {
  readonly animator: Animator;
  readonly body: Body;
  heading: number;
  readonly home: Vector3;
  readonly id: number;
  mood: Mood;
  readonly position: Vector3;
  readonly role: Role;
  readonly seed: number;
}

const homeWork: Partial<Record<Role, number>> = {
  apprentice: 2,
  baker: 1,
  keeper: 4,
  merchant: 3,
  miller: 0,
  smith: 2,
  guard: 5,
};
const craftPose: Readonly<Record<Role, PoseName | null>> = {
  apprentice: "carry",
  baker: "carry",
  bandit: "observe",
  builder: "hammer",
  child: "cheer",
  elder: "talk",
  farmer: "carry",
  guard: "observe",
  keeper: "pray",
  merchant: "talk",
  miller: "carry",
  smith: "hammer",
};
const faceOf: Readonly<Record<Mood, Expression>> = {
  afraid: "afraid",
  hostile: "hostile",
  warm: "warm",
  wary: "wary",
};
const answerOf: Readonly<Record<Mood, PoseName>> = {
  afraid: "afraid",
  hostile: "threaten",
  warm: "talk",
  wary: "observe",
};

function homeOf(
  seed: number,
  person: Person,
  doors: ReadonlyMap<number, { readonly x: number; readonly z: number }>,
  cx: number,
  cy: number,
): Vector3 {
  const jitter = (salt: number): number =>
    ((hash(seed, person.id, 3, salt) % 1000) / 1000 - 0.5) * 3;
  const work = homeWork[person.role];
  const door = work === undefined ? undefined : doors.get(work);
  if (door !== undefined)
    return new Vector3(door.x * 0.86 + jitter(1), 0, door.z * 0.86 + jitter(2));
  const angle = (hash(seed, person.id, 5, 9) % 360) * (Math.PI / 180);
  const ring =
    person.role === "child"
      ? 7
      : person.role === "elder"
        ? 10
        : person.role === "bandit"
          ? 40
          : person.role === "farmer"
            ? 36
            : 16;
  const spot =
    person.role === "builder"
      ? workSpot(seed, cx, cy, hash(seed, person.id, 6, 1) % works.length)
      : null;
  return spot === null
    ? new Vector3(Math.cos(angle) * ring, 0, Math.sin(angle) * ring)
    : new Vector3(spot.x * 0.8 + jitter(3), 0, spot.z * 0.8 + jitter(4));
}

export function createCrowd(): Crowd {
  const group = new Group();
  const alive = new Map<number, Living>();
  let order: Living[] = [];
  return {
    group,
    souls: () => order,
    sync(seed, place, week, doors, cx, cy) {
      const people = place === undefined ? [] : living(place).slice(0, 12);
      const wanted = new Set(people.map((one) => one.id));
      for (const [id, one] of alive) {
        if (wanted.has(id)) continue;
        one.body.dispose();
        alive.delete(id);
      }
      for (const person of people) {
        const kept = alive.get(person.id);
        if (kept !== undefined) {
          kept.mood = moodOf(person);
          continue;
        }
        const body = createBody(lookOf(seed, person, week), seed, person.id);
        group.add(body.group);
        const home = homeOf(seed, person, doors, cx, cy);
        alive.set(person.id, {
          animator: createAnimator(body, person.id * 7 + 3),
          body,
          heading: Math.atan2(-home.x, -home.z),
          home,
          id: person.id,
          mood: moodOf(person),
          position: home.clone(),
          role: person.role,
          seed,
        });
      }
      order = people
        .map((one) => alive.get(one.id))
        .filter((one): one is Living => one !== undefined);
    },
    update(dt, time, near, selected, reaction, speaking, ground) {
      for (const one of order) {
        // A day in pieces of a few seconds: in each, by a roll on its number, the soul works at home, walks to a neighbour or the well,
        // or stands looking round.
        const length = 7 + (one.id % 5);
        const piece = Math.floor((time + one.id * 1.7) / length);
        const roll = hash(one.seed, one.id, piece, 77) % 10;
        const others = order.filter((other) => other !== one);
        const visit =
          others[
            hash(one.seed, one.id, piece, 78) % Math.max(1, others.length)
          ];
        const away =
          roll >= 6 && roll < 9 ? (visit?.home ?? new Vector3(0, 0, 0)) : null;
        let goal = away === null ? one.home : away.clone().lerp(one.home, 0.35);
        let pose: PoseName | null =
          roll < 6 ? craftPose[one.role] : roll === 9 ? "talk" : null;
        let mood: Expression = faceOf[one.mood];
        const toWanderer = near.wanderer.clone().sub(one.position).setY(0);
        const close = toWanderer.length();
        if (selected === one.id) {
          goal = one.position;
          pose = answerOf[one.mood];
        }
        if (
          reaction !== null &&
          reaction.id === one.id &&
          time < reaction.until
        ) {
          goal = one.position;
          pose = reaction.pose;
        }
        if (one.role === "bandit" && close < 12) mood = "hostile";
        const step = goal.clone().sub(one.position).setY(0);
        const gap = step.length();
        const pace = one.role === "child" ? 2.2 : 1.15;
        if (gap > 0.3) {
          pose = null;
          one.heading = Math.atan2(step.x, step.z);
          one.position.addScaledVector(
            step.normalize(),
            Math.min(gap, pace * dt),
          );
        } else if (selected === one.id || close < 2.6)
          one.heading = Math.atan2(toWanderer.x, toWanderer.z);
        one.position.y = ground(one.position.x, one.position.z);
        const head = near.wanderer.clone().add(new Vector3(0, 1.55, 0));
        one.animator.update({
          dt,
          ground,
          heading: one.heading,
          look: close < 9 ? head : null,
          mood,
          pose,
          position: one.position,
          speaking: speaking && selected === one.id,
        });
        one.body.detail(one.position.distanceTo(near.camera) < 10);
      }
    },
  };
}
