import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";

import { eraOf } from "../rules/calendar.ts";
import { crowdAt, gatheringAt } from "../rules/crowd.ts";
import { createBumps, type Mover } from "./bumps.ts";
import type { DayState, Frost } from "../rules/types.ts";
import { spotNamed } from "../rules/places.ts";
import { metres } from "./city.ts";
import { box, hash } from "./hash.ts";
import { painted } from "./boards.ts";
import { doingOf, gather, type Gathered } from "./crowd-people.ts";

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
const where = new Vector3();
const unit = new Vector3(1, 1, 1);
const jackets = [
  "#ff5d5d",
  "#5beac6",
  "#ffd166",
  "#6aa8ff",
  "#ff9ecf",
  "#c9c2ff",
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

export function buildCrowd(): Crowd {
  const root = new Group();
  root.name = "crowd";
  // The riot's placards, or a Degen Dash champion's cheers.
  const placards = painted("FREE FROST", "#ff5d5d");
  const cheers = painted("CHAMPION!", "#f2c14e");
  const signs = new InstancedMesh(new PlaneGeometry(1, 0.6), placards, count);
  const robots = new InstancedMesh(
    new BoxGeometry(0.9, 0.8, 1.2),
    new MeshStandardMaterial({
      color: "#c7d2e0",
      emissive: "#1d5d7a",
      flatShading: true,
    }),
    count,
  );
  for (const [name, mesh] of [
    ["crowd-signs", signs],
    ["robots", robots],
  ] as const) {
    mesh.name = name;
    root.add(mesh);
  }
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
        people = gather(count);
        root.add(people.company.group);
      }
      if (people !== null) people.company.group.visible = !robotic;
      const loud = gathering === "riot" || gathering === "parade";
      signs.visible = loud;
      signs.material = gathering === "parade" ? cheers : placards;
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
            index % 2 === 0
              ? box(x, 0.4, z + roll, 0.9, 0.8, 1.2)
              : box(x + roll, 0.4, z, 1.2, 0.8, 0.9),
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
        people?.put(
          index,
          at.x,
          at.lift,
          at.z,
          Math.atan2(toX - at.x, toZ - at.z) + (hash(index, 7, 2) - 0.5) * 0.7,
          lean > 0 ? tilt : null,
          0.95 + hash(index, 2, 8) * 0.1,
          gathering === "party"
            ? "#5d6470"
            : (jackets[index % jackets.length] ?? "#ffffff"),
          doingOf(gathering, seconds, row * 0.12, index % 2 === 1, ice),
        );
        signs.setMatrixAt(
          index,
          matrix.compose(
            where.set(
              at.x + (at.tip?.x ?? 0) * 2.3 * Math.sin(lean),
              2.3 * Math.cos(lean) + at.lift,
              at.z + (at.tip?.z ?? 0) * 2.3 * Math.sin(lean),
            ),
            tilt,
            unit,
          ),
        );
      }
      for (const mesh of [signs, robots])
        mesh.instanceMatrix.needsUpdate = true;
      people?.company.settle();
    },
  };
}

// Which crowd a day has: the rules' (a Degen Dash champion's parade, the riot before the speech on the first morning, the party once Moon
// Night's dream is dreamt), or else the robots on Launch Day.
export const gatheringOf = (state: DayState): Gathering | null =>
  gatheringAt(state) ??
  (state.gate <= 0 && eraOf(state.day) === 4 ? "robots" : null);
