import { Group, Quaternion, Vector3 } from "three";

import { block, lots } from "../rules/constants.ts";
import { createBumps, type Mover } from "./bumps.ts";
import { gather, walks, type Gathered } from "./crowd-people.ts";
import { hash } from "./hash.ts";

// The people of Nakasato going about their day: walkers strolling round the pavements of every block, each in their own clothes and
// walking as their kind walks, and pairs stopped on the corner talking, one waving their hands about while the other listens. They are
// real people made coarse for a crowd (`crowd-people.ts`), and only the nearest of each kind are drawn, so a whole city of them costs
// what a street does. Bumped into by the hero they stagger, fall and get up, or hop clear of a ride (`bumps.ts`). Nobody here is anyone
// in particular, and nothing they do touches the rules.
export interface Walkers {
  readonly root: Group;
  // `busy` (0 to 1) is how full the streets are; `near` is where the nearest are drawn round (metres), the hero by default.
  show(
    seconds: number,
    busy: number,
    hero?: Mover | null,
    near?: { readonly x: number; readonly z: number },
  ): void;
}

const coats = [
  "#e63946",
  "#2f6fb5",
  "#ffd166",
  "#3fae6b",
  "#ff9ecf",
  "#c9b6ff",
  "#ff8a5b",
  "#f4f8ff",
  "#2a2f45",
] as const;
interface Walker {
  readonly box: readonly [number, number, number, number];
  readonly phase: number;
  readonly speed: number;
}
interface Pair {
  readonly turn: number;
  readonly x: number;
  readonly z: number;
}
const walkers: Walker[] = [];
const pairs: Pair[] = [];
for (let borough = 0; borough < 9; borough += 1)
  lots.forEach(([north, south], lane) =>
    lots.forEach(([west, east], column) => {
      const left = (block * (borough % 3) + west) / 100 - 0.8;
      const top = (block * Math.floor(borough / 3) + north) / 100 - 0.8;
      const right = (block * (borough % 3) + east) / 100 + 0.8;
      const bottom = (block * Math.floor(borough / 3) + south) / 100 + 0.8;
      const lot = borough * 4 + lane * 2 + column;
      for (let k = 0; k < 4; k += 1)
        walkers.push({
          box: [left, top, right, bottom],
          phase: hash(lot, k, 1) * 200,
          speed: (0.7 + hash(lot, k, 2) * 0.5) * (k % 2 === 0 ? 1 : -1),
        });
      const along = 6 + hash(lot, 9, 3) * 30;
      pairs.push({ turn: 0, x: left + along, z: bottom });
    }),
  );
const people = walkers.length + pairs.length * 2;

// A point on a lot's pavement ring, `distance` metres round it clockwise from its north-west corner, and the way along it.
function round(
  box: Walker["box"],
  distance: number,
): readonly [number, number, number] {
  const [x0, z0, x1, z1] = box;
  const w = x1 - x0;
  const h = z1 - z0;
  const total = 2 * (w + h);
  const at = ((distance % total) + total) % total;
  if (at < w) return [x0 + at, z0, 0];
  if (at < w + h) return [x1, z0 + at - w, Math.PI / 2];
  if (at < 2 * w + h) return [x1 - (at - w - h), z1, Math.PI];
  return [x0, z1 - (at - 2 * w - h), -Math.PI / 2];
}

// How many of each of the four kinds are drawn at most, nearest first.
const each = 16;
const tipAxis = new Vector3();

export function buildWalkers(): Walkers {
  const root = new Group();
  root.name = "walkers";
  // Made the first time the streets are shown, as making them takes a moment.
  let made: Gathered | null = null;
  const placed = createBumps(people);
  const tipQ = new Quaternion();
  const spots = Array.from({ length: people }, () => ({ gap: 0, x: 0, z: 0 }));
  return {
    root,
    show(seconds, busy, hero = null, near) {
      root.visible = busy > 0;
      if (!root.visible) return;
      if (made === null) {
        made = gather(each * 4);
        root.add(made.company.group);
      }
      const crowd = made;
      const [cx, cz] =
        near === undefined
          ? hero === null
            ? [180, 180]
            : [hero.x, hero.z]
          : [near.x, near.z];
      // Where everybody is now, before any is drawn, so the nearest of each kind can be found.
      walkers.forEach((walker, index) => {
        const [x, z] = round(walker.box, walker.phase + walker.speed * seconds);
        const spot = spots[index];
        if (spot !== undefined)
          Object.assign(spot, { gap: Math.hypot(x - cx, z - cz), x, z });
      });
      pairs.forEach((pair, index) => {
        for (const side of [0, 1]) {
          const spot = spots[walkers.length + index * 2 + side];
          const x = pair.x + (side === 0 ? -0.45 : 0.45);
          if (spot !== undefined)
            Object.assign(spot, {
              gap: Math.hypot(x - cx, pair.z - cz),
              x,
              z: pair.z,
            });
        }
      });
      const shown = Math.round(each * Math.min(1, busy));
      for (let kind = 0; kind < 4; kind += 1) {
        const nearest = spots
          .map((spot, index) => ({ gap: spot.gap, index }))
          .filter(({ index }) => index % 4 === kind)
          .sort((a, b) => a.gap - b.gap)
          .slice(0, shown);
        nearest.forEach(({ index }, slot) => {
          const spot = spots[index];
          if (spot === undefined) return;
          const at = placed(index, spot.x, spot.z, seconds, hero);
          const tip =
            at.tip === null || at.tip.lean === 0
              ? null
              : tipQ.setFromAxisAngle(
                  tipAxis.set(at.tip.z, 0, -at.tip.x).normalize(),
                  at.tip.lean,
                );
          const coat =
            coats[Math.floor(hash(index, 1, 7) * coats.length)] ?? "#ffffff";
          const tall = 0.94 + hash(index, 5, 7) * 0.12;
          const walker = walkers[index];
          if (walker !== undefined) {
            const [, , heading] = round(
              walker.box,
              walker.phase + walker.speed * seconds,
            );
            const turn =
              Math.PI / 2 - heading + (walker.speed < 0 ? Math.PI : 0);
            const doing = {
              at: (seconds + walker.phase) * Math.abs(walker.speed) * 0.8,
              move: walks[kind] ?? "walkEasy",
            };
            crowd.put(
              slot * 4 + kind,
              at.x,
              at.lift,
              at.z,
              turn,
              tip,
              tall,
              coat,
              at.tip === null ? doing : { at: 0, move: "standEasy" },
            );
            return;
          }
          // One of a pair: the left one talks with their hands, the right one listens and laughs now and then.
          const talker = (index - walkers.length) % 2 === 0;
          const move = talker
            ? "answer"
            : Math.sin(seconds * 0.4 + index) > 0.7
              ? "laugh"
              : "standEasy";
          crowd.put(
            slot * 4 + kind,
            at.x,
            at.lift,
            at.z,
            talker ? Math.PI / 2 : -Math.PI / 2,
            tip,
            tall,
            coat,
            { at: seconds + index, move },
          );
        });
      }
      crowd.company.show(shown * 4);
      crowd.company.settle();
    },
  };
}
