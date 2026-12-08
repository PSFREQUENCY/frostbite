import { arrowTo } from "./app-route.ts";
import { perDay } from "./rules/road/flow.ts";
import type { RoadState } from "./rules/road/types.ts";
import { goalWords } from "./ui/town-words.ts";
import { routeTo, type Point } from "./world/paths.ts";
import { pick } from "./world/pick.ts";
import { frontOf, fronts } from "./world/town-map.ts";

// Guidance, as in Degen Dungeon: the places worth going on the Road as it stands, numbered (the doors that move the week on first, then
// the parks, the WAGMI trail and the Underground while there is something to do there), the one the player is heading for (the nearest
// of the first kind, until they pick another by its number or by tapping the map), and the way there, for the small map and the ground
// to glow along.

export interface Goal {
  readonly at: number;
  readonly label: string;
  // Whether going there moves the week on.
  readonly main: boolean;
}

// Before the main event is made, what moves the player on is the work toward it: a spar at the outdoor rings and a climb each day, then
// home to sleep.
function practiceFor(road: RoadState, home: number): number[] {
  const today = [
    ...(road.sparred !== road.day ? [frontOf("park", 1)] : []),
    ...(road.summit < 3 && road.climbed !== road.day
      ? [frontOf("trail", 0)]
      : []),
  ];
  return today.length > 0 ? today : [frontOf("home", home)];
}

export function goalsFor(road: RoadState, home: number): Goal[] {
  const climbs = road.summit;
  const main =
    road.week >= 5 && road.contender === 0
      ? practiceFor(road, home)
      : road.week >= 5
        ? [frontOf("shuttle", 0)]
        : [0, 1, 2, 3].map((gym) => frontOf("gym", gym));
  const goals: Goal[] = main.map((at) => ({
    at,
    label: pick(fronts, at).sign,
    main: true,
  }));
  const extra = (at: number, label: string): void => {
    goals.push({ at, label, main: false });
  };
  if (road.calm < perDay) extra(frontOf("park", 0), goalWords.meditate);
  const listed = (at: number): boolean => goals.some((goal) => goal.at === at);
  if (road.sparred !== road.day && !listed(frontOf("park", 1)))
    extra(frontOf("park", 1), goalWords.spar);
  if (climbs < 3 && !listed(frontOf("trail", 0)))
    extra(frontOf("trail", 0), goalWords.climb);
  extra(frontOf("metro", 0), goalWords.underground);
  return goals;
}

export interface Heading {
  readonly at: number;
  readonly points: readonly Point[];
  readonly arrow: string;
  readonly distance: number;
}

export interface Guide {
  // Heads for goal number `n` (from 1) in the list last shown; false when there is no such goal.
  choose(n: number): boolean;
  // Heads for front `at` (a tap on the map).
  set(at: number): void;
  // Where the player is heading from (x, z) among `goals`, and the way there; drops a choice that is no longer a goal.
  heading(goals: readonly Goal[], x: number, z: number): Heading;
  reset(): void;
}

export function createGuide(): Guide {
  let chosen = -1;
  let shown: readonly Goal[] = [];
  return {
    choose(n) {
      const goal = shown[n - 1];
      if (goal === undefined) return false;
      chosen = goal.at;
      return true;
    },
    heading(goals, x, z) {
      shown = goals;
      if (!goals.some((goal) => goal.at === chosen)) chosen = -1;
      let at = chosen;
      let best = Infinity;
      if (at < 0)
        for (const goal of goals) {
          const way = routeTo([x, z], goal.at);
          if (goal.main && way.length < best) {
            best = way.length;
            at = goal.at;
          }
        }
      // However the routes come out, head somewhere: the first goal.
      if (at < 0) at = goals[0]?.at ?? frontOf("shuttle", 0);
      const way = routeTo([x, z], at);
      return {
        arrow: arrowTo(x, z, pick(way.points, 0)),
        at,
        distance: Math.round(way.length),
        points: way.points,
      };
    },
    reset() {
      chosen = -1;
    },
    set(at) {
      chosen = at;
    },
  };
}
