import { Group } from "three";

import { block, lots } from "../rules/constants.ts";
import { createBumps, type Mover } from "./bumps.ts";
import { buildBags } from "./carried.ts";
import { gather, walks, type Gathered } from "./crowd-people.ts";
import { hash } from "./hash.ts";
import { hillAt } from "./hill.ts";
import { inShot } from "./lens.ts";
import { lanes, stepRound, type Solid } from "./pavement.ts";
import { dexLot, stairs } from "./podium.ts";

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
    // What stands on the pavements today and not every day (a hero's patio, their things put out).
    standing?: readonly Solid[],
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
      const lot = borough * 4 + lane * 2 + column;
      const edge = [
        (block * (borough % 3) + west) / 100,
        (block * Math.floor(borough / 3) + north) / 100,
        (block * (borough % 3) + east) / 100,
        (block * Math.floor(borough / 3) + south) / 100,
      ] as const;
      // Those going one way keep to the walls, those going the other to the kerb, so nobody walks through anybody.
      for (let k = 0; k < 4; k += 1) {
        const out = lanes[k % 2] ?? 0.8;
        walkers.push({
          box: [edge[0] - out, edge[1] - out, edge[2] + out, edge[3] + out],
          phase: hash(lot, k, 1) * 200,
          speed: (0.7 + hash(lot, k, 2) * 0.5) * (k % 2 === 0 ? 1 : -1),
        });
      }
      // Two stopped to talk stand out of the way, by the kerb.
      const along = 6 + hash(lot, 9, 3) * 30;
      pairs.push({ turn: 0, x: edge[0] + along, z: edge[3] + 2.3 });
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

// Where somebody is on their way round: beside whatever stands on their line, and out in front of the Global DEX's steps, not along them.
export function wayRound(
  box: Walker["box"],
  distance: number,
  more: readonly Solid[] = [],
): readonly [number, number, number] {
  const [x, z, heading] = round(box, distance);
  const steps =
    Math.abs(z - dexLot.z0 / 100) < 2 &&
    x > stairs.x0 - 3 &&
    x < stairs.x1 + 3 &&
    heading === 0;
  if (steps) {
    const inside = Math.min(x - stairs.x0 + 3, stairs.x1 + 3 - x) / 2.4;
    const line = stairs.z0 - 0.35 - (dexLot.z0 / 100 - z) * 0.5;
    return [x, z + (line - z) * Math.min(1, inside), heading];
  }
  const [px, pz] = stepRound(x, z, Math.cos(heading), Math.sin(heading), more);
  return [x + px, z + pz, heading];
}

// How many are drawn at most, nearest first.
const most = 64;

export function buildWalkers(): Walkers {
  const root = new Group();
  root.name = "walkers";
  // Made the first time the streets are shown, as making them takes a moment.
  let made: Gathered | null = null;
  const bumps = createBumps(people);
  const bags = buildBags(most);
  root.add(bags.mesh);
  const spots = Array.from({ length: people }, () => ({ gap: 0, x: 0, z: 0 }));
  return {
    root,
    show(seconds, busy, hero = null, near, standing = []) {
      root.visible = busy > 0;
      if (!root.visible) return;
      if (made === null) {
        made = gather(most);
        root.add(made.company.group);
      }
      const crowd = made;
      const [cx, cz] =
        near === undefined
          ? hero === null
            ? [180, 180]
            : [hero.x, hero.z]
          : [near.x, near.z];
      // They walk round a hero who is standing still.
      const around =
        hero === null || hero.moving
          ? standing
          : [...standing, { r: 0.45, x: hero.x, z: hero.z }];
      // Where everybody is now, before any is drawn, so the nearest can be found.
      walkers.forEach((walker, index) => {
        const [x, z] = wayRound(
          walker.box,
          walker.phase + walker.speed * (seconds - bumps.late(index, seconds)),
          around,
        );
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
      const shown = Math.round(most * Math.min(1, busy));
      const nearest = spots
        .map((spot, index) => ({ gap: spot.gap, index }))
        .sort((a, b) => a.gap - b.gap)
        .slice(0, shown);
      for (const { index } of nearest) {
        const spot = spots[index];
        if (spot === undefined || inShot(spot.x, spot.z)) continue;
        const coat =
          coats[Math.floor(hash(index, 1, 7) * coats.length)] ?? "#ffffff";
        const walker = walkers[index];
        // One of a pair: the left one talks with their hands, the right one listens and laughs now and then.
        const talker = (index - walkers.length) % 2 === 0;
        const since = seconds - bumps.late(index, seconds);
        const going =
          walker === undefined
            ? {
                doing: {
                  at: seconds + index,
                  move: talker
                    ? ("answer" as const)
                    : Math.sin(seconds * 0.4 + index) > 0.7
                      ? ("laugh" as const)
                      : ("standEasy" as const),
                },
                turn: talker ? Math.PI / 2 : -Math.PI / 2,
              }
            : {
                doing: {
                  at: (since + walker.phase) * Math.abs(walker.speed) * 0.8,
                  move: walks[index % walks.length] ?? "walkEasy",
                },
                turn:
                  Math.PI / 2 -
                  round(walker.box, walker.phase + walker.speed * since)[2] +
                  (walker.speed < 0 ? Math.PI : 0),
              };
        const now = bumps.place(
          index,
          { ...going, x: spot.x, z: spot.z },
          seconds,
          hero,
          walker !== undefined,
        );
        const drawn = crowd.add(
          index,
          now.x,
          hillAt(now.x, now.z),
          now.z,
          now.turn,
          0.94 + hash(index, 5, 7) * 0.12,
          coat,
          now.doing,
        );
        // One in four has been to the shops.
        if (drawn && walker !== undefined && hash(index, 8, 3) < 0.25)
          bags.put(index, crowd, hillAt(now.x, now.z), now.turn);
      }
      crowd.settle();
      bags.settle();
    },
  };
}
