import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from "three";

import { eraOf } from "../rules/calendar.ts";
import { crowdAt, gatheringAt } from "../rules/crowd.ts";
import { createBumps, type Mover } from "./bumps.ts";
import type { DayState, Frost } from "../rules/types.ts";
import { spotNamed } from "../rules/places.ts";
import { metres } from "./city.ts";
import { hash } from "./hash.ts";
import { doingOf, gather, type Gathered } from "./crowd-people.ts";
import { whole } from "./kit/kit.ts";
import { kitMaterial } from "./kit/material.ts";
import { buildPlacards } from "./placards.ts";

// The town in numbers: the FREE FROST riot packing The Exchange on the first morning (signs up, bouncing), the Moon Night party under
// Moon Tower (every one of them in the same hooded parka), a Degen Dash champion's parade, and the delivery robots rolling the streets on
// Launch Day. The people are real people made coarse for a crowd, drawn all at once and dancing on the beat (`crowd-people.ts`); nobody in
// it is anyone in particular. The people stand where the rules put them
// (`rules/crowd.ts`), so the freeze ray can catch them; one frozen stands stock still in its ice until it thaws.
export type Gathering = "parade" | "party" | "riot" | "robots";
const count = 160;
const matrix = new Matrix4();
const tilt = new Quaternion();
const axis = new Vector3();
const white = new Color("#ffffff");
const liveries = [white, new Color("#ffb000"), new Color("#38b6d8")];
const jackets = [
  "#a8322c",
  "#e8e2d4",
  "#24324f",
  "#d39a2d",
  "#2f6b57",
  "#1d1c20",
  "#c56a86",
  "#6f7f8f",
  "#7a3b5e",
  "#3c7ea6",
  "#b9552b",
] as const;

// What each crowd faces (metres): the riot, Frost on the Global DEX steps; the party, Moon Tower; the parade, the champion's float.
const facing = (gathering: Gathering): readonly [number, number] => {
  const frost = spotNamed("frost");
  if (gathering === "riot" && frost !== undefined)
    return [metres(frost.x), metres(frost.z)];
  return gathering === "party" ? [210, 150] : [180, 173];
};

// Where each of the Launch Day robots rolls from: on the streets of a borough, near its middle (metres).
function spot(
  index: number,
  around: readonly [number, number],
  spread: number,
): readonly [number, number] {
  const along = (hash(index, 3, 9) - 0.5) * 2 * spread;
  const across = (hash(index, 5, 1) - 0.5) * 16;
  return index % 2 === 0
    ? [around[0] + across, around[1] + along]
    : [around[0] + along, around[1] + across];
}

export interface Crowd {
  readonly root: Group;
  // `hero` bumps into the people of a riot or a party as into anyone on the street (`bumps.ts`); the frozen do not move.
  show(
    gathering: Gathering | null,
    seconds: number,
    hero?: Mover | null,
    frozen?: readonly Frost[],
  ): void;
}

export function buildCrowd(eye?: Vector3): Crowd {
  const root = new Group();
  root.name = "crowd";
  const cards = buildPlacards();
  const robots = new InstancedMesh(whole("courier"), kitMaterial(), count);
  robots.name = "robots";
  for (let index = 0; index < count; index += 1)
    robots.setColorAt(index, liveries[index % 3] ?? white);
  root.add(cards.root, robots);
  const placed = createBumps(count);
  // Made the first time a crowd of people is out, as making them takes a moment.
  let people: Gathered | null = null;
  return {
    root,
    show(gathering, seconds, hero = null, frozen = []) {
      root.visible = gathering !== null;
      if (gathering === null) return;
      const still = new Set(frozen.map(({ id }) => id));
      const robotic = gathering === "robots";
      if (!robotic && people === null) {
        people = gather(count, eye);
        root.add(people.company.group);
      }
      if (people !== null) people.company.group.visible = !robotic;
      const loud = gathering === "riot" || gathering === "parade";
      cards.show(loud, gathering === "parade");
      robots.visible = robotic;
      const [toX, toZ] = facing(gathering);
      for (let index = 0; index < count; index += 1) {
        const stand = robotic ? null : crowdAt(gathering, index);
        const [x, z] =
          stand === null
            ? spot(
                index,
                [
                  60 + 120 * (index % 3),
                  60 + 120 * Math.floor((index % 9) / 3),
                ],
                50,
              )
            : [metres(stand.x), metres(stand.z)];
        if (robotic) {
          const roll = Math.sin(seconds * 0.5 + index) * 20;
          robots.setMatrixAt(
            index,
            matrix
              .makeRotationY(
                (index % 2 === 0 ? 0 : Math.PI / 2) +
                  (Math.cos(seconds * 0.5 + index) < 0 ? Math.PI : 0),
              )
              .setPosition(
                index % 2 === 0 ? x : x + roll,
                0,
                index % 2 === 0 ? z + roll : z,
              ),
          );
          continue;
        }
        const ice = still.has(`crowd-${String(index)}`);
        const at = ice
          ? { lift: 0, tip: null, x, z }
          : placed(index, x, z, seconds, hero);
        // Knocked over, a body tips about its feet the way it went, sign and all.
        const lean = at.tip?.lean ?? 0;
        tilt.setFromAxisAngle(
          axis.set(at.tip?.z ?? 0, 0, -(at.tip?.x ?? 0)).normalize(),
          lean,
        );
        const row = Math.floor(index / 12);
        const way =
          Math.atan2(toX - at.x, toZ - at.z) + (hash(index, 7, 2) - 0.5) * 0.7;
        people?.put(
          index,
          at.x,
          at.lift,
          at.z,
          way,
          lean > 0 ? tilt : null,
          0.95 + hash(index, 2, 8) * 0.1,
          gathering === "party"
            ? "#5d6470"
            : (jackets[index % jackets.length] ?? "#ffffff"),
          doingOf(gathering, seconds, row * 0.12, index % 2 === 1, ice),
        );
        if (loud)
          cards.put(index, at, lean > 0 ? tilt : null, lean, way, seconds);
      }
      cards.settle();
      robots.instanceMatrix.needsUpdate = true;
      people?.company.settle();
    },
  };
}

// Which crowd a day has: the rules' (a Degen Dash champion's parade, the riot before the speech on the first morning, the party once Moon
// Night's dream is dreamt), or else the robots on Launch Day.
export const gatheringOf = (state: DayState): Gathering | null =>
  gatheringAt(state) ??
  (state.gate <= 0 && eraOf(state.day) === 4 ? "robots" : null);
