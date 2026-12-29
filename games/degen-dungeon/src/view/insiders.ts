import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";

import { underground } from "../rules/caves.ts";
import type { DayState } from "../rules/types.ts";
import { rooms } from "../rules/rooms.ts";
import { venues } from "../rules/venues.ts";
import { centreOf } from "../rules/world.ts";
import { bazaarPlans } from "./bazaar.ts";
import { createBumps, type Mover } from "./bumps.ts";
import { hallPlans, type Plan } from "./insider-plans.ts";
import { placeOf, there } from "./insider-poses.ts";
import { gather, walks, type Gathered } from "./crowd-people.ts";
import type { Doing as Movement } from "./people/crowd/company.ts";
import { pumpPeriod, shopPlans, streetPlans } from "./shop-plans.ts";
import { sharedKit, whole, type KitName } from "./kit/kit.ts";
import { hillAt } from "./hill.ts";

// The people inside the landmarks, the Underground Bazaar, the walk-in shops and on the streets (`insider-plans.ts`, `bazaar.ts` and
// `shop-plans.ts` say who and where), drawn only in the places near the hero, the nearest first: real people made coarse for a crowd
// (`crowd-people.ts`), walking as their kind walks, cheering as they trade, dancing to the music, perched as if on a stool to sit; a
// shopping bag in a shopper's hand; a board under a skater. Walked into, they stagger out of the way like the street's people
// (`bumps.ts`). Nothing here touches the rules.
export interface Insiders {
  readonly root: Group;
  show(state: DayState | null, mover: Mover | null, seconds: number): void;
}

export const people: readonly Plan[] = [
  ...hallPlans,
  ...bazaarPlans,
  ...shopPlans,
  ...streetPlans,
];
// Where a place is (metres) and how near the hero must be for its people to be drawn: a landmark, a walk-in shop, a borough's streets.
// The bazaar's are drawn while the hero is underground.
export function anchorOf(place: number): readonly [number, number, number] {
  if (place >= 2_000) {
    const { x, z } = centreOf(place - 2_000);
    return [x / 100, z / 100, 75];
  }
  if (place >= 1_000) {
    const room = rooms[place - 1_000]?.room;
    return room === undefined
      ? [0, 0, 0]
      : [(room.x0 + room.x1) / 200, (room.z0 + room.z1) / 200, 40];
  }
  const venue = venues[place];
  return venue === undefined
    ? [0, 0, 0]
    : [venue.middle.x / 100, venue.middle.z / 100, 52];
}
const anchors = new Map(
  [...new Set(people.map(({ place }) => place))].map((place) => [
    place,
    anchorOf(place),
  ]),
);
// How many are drawn at most, of each of the four kinds.
const each = 24;
const dances = ["groove", "danceEasy", "danceLight", "swing"] as const;
// What a person in a place is doing, as one of the crowd's movements.
const movementOf = (plan: Plan, kind: number, seconds: number): Movement => {
  const t = seconds + plan.phase;
  switch (plan.doing) {
    case "ring":
    case "line":
      return {
        at: t * Math.max(0.6, Math.abs(plan.pace)) * 0.8,
        move: walks[kind] ?? "walkEasy",
      };
    case "trade":
      return { at: t, move: "cheer" };
    case "dance":
      return { at: t, move: dances[kind] ?? "groove" };
    // Halfway down a squat is as near to sitting on a stool as a standing body comes.
    case "sit":
      return { at: 0.5, move: "squats" };
    case "skate":
    case "ride":
      return { at: t, move: "standSteady" };
    case "stand":
      return { at: t, move: "standEasy" };
  }
};

const matrix = new Matrix4();
const part = new Matrix4();
const turn = new Matrix4();
const spin = new Quaternion();
const tip = new Quaternion();
const axis = new Vector3();
const at = new Vector3();
const one = new Vector3(1, 1, 1);

export function buildInsiders(): Insiders {
  const root = new Group();
  root.name = "insiders";
  const kit = (model: KitName, name: string): InstancedMesh => {
    const made = new InstancedMesh(whole(model), sharedKit().solid, each * 4);
    made.name = name;
    // The people move between places all over the city (and under it), so no one bounding sphere holds them.
    made.frustumCulled = false;
    root.add(made);
    return made;
  };
  const bags = kit("bag", "insider-bags");
  const boards = kit("board", "insider-boards");
  const paint = new Color();
  const placed = createBumps(people.length);
  // Made the first time anybody is near, as making them takes a moment.
  let made: Gathered | null = null;
  return {
    root,
    show(state, mover, seconds) {
      root.visible = state !== null;
      if (state === null) return;
      const below = underground(state.x, state.z);
      const [hx, hz] = [state.x / 100, state.z / 100];
      const active = new Set<number>(
        below
          ? [-1]
          : [...anchors].flatMap(([place, [ax, az, reach]]) =>
              place >= 0 && Math.hypot(ax - hx, az - hz) < reach ? [place] : [],
            ),
      );
      const here = people.flatMap((plan, index) => {
        if (!active.has(plan.place) || !there(plan, seconds, pumpPeriod))
          return [];
        const where = placeOf(plan, seconds);
        return [
          { gap: Math.hypot(where.x - hx, where.z - hz), index, plan, where },
        ];
      });
      if (made === null && here.length > 0) {
        made = gather(each * 4);
        made.company.group.name = "insider-people";
        root.add(made.company.group);
      }
      const crowd = made;
      const counts = [0, 0, 0, 0];
      let bagged = 0;
      let boarded = 0;
      for (const { index, plan, where } of here.sort((a, b) => a.gap - b.gap)) {
        const kind = index % 4;
        const slot = counts[kind] ?? 0;
        if (crowd === null || slot >= each) continue;
        counts[kind] = slot + 1;
        // Only people on the hero's floor can be bumped into.
        const ground =
          Math.abs(where.y - plan.y) < 0.01 &&
          plan.doing !== "ride" &&
          plan.y < 2;
        const moved = placed(
          index,
          where.x,
          where.z,
          seconds,
          ground ? mover : null,
        );
        const lean = moved.tip?.lean ?? 0;
        tip.setFromAxisAngle(
          axis.set(moved.tip?.z ?? 0, 0, -(moved.tip?.x ?? 0)).normalize(),
          lean,
        );
        const skating = plan.doing === "skate";
        const y =
          where.y +
          moved.lift +
          (skating ? 0.125 : 0) +
          (plan.y === 0 ? hillAt(where.x, where.z) : 0);
        crowd.put(
          slot * 4 + kind,
          moved.x,
          y,
          moved.z,
          where.face,
          lean > 0 ? tip : null,
          1,
          plan.coat,
          movementOf(plan, kind, seconds),
        );
        spin.setFromAxisAngle(axis.set(0, 1, 0), where.face);
        matrix.compose(at.set(moved.x, y, moved.z), tip.multiply(spin), one);
        if (plan.bag && bagged < each * 4) {
          part.makeTranslation(0.36, 0.74, 0.05);
          bags.setMatrixAt(bagged, turn.multiplyMatrices(matrix, part));
          bags.setColorAt(
            bagged,
            paint.set(
              ["#d84a86", "#e8b23a", "#2fa58a"][index % 3] ?? "#ffd166",
            ),
          );
          bagged += 1;
        }
        if (skating && boarded < each * 4) {
          part.makeTranslation(0, -0.125, 0);
          boards.setMatrixAt(boarded, turn.multiplyMatrices(matrix, part));
          boards.setColorAt(boarded, paint.set("#ff7a1a"));
          boarded += 1;
        }
      }
      crowd?.company.show(counts);
      crowd?.company.settle();
      for (const [kit, drawn] of [
        [bags, bagged],
        [boards, boarded],
      ] as const) {
        kit.count = drawn;
        kit.instanceMatrix.needsUpdate = true;
        if (kit.instanceColor !== null) kit.instanceColor.needsUpdate = true;
      }
    },
  };
}
