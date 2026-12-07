import { routeTo, type Point } from "./world/paths.ts";
import { pick } from "./world/pick.ts";
import { walkTo, type Walker } from "./world/walker.ts";

// Tap to walk, across the town: the way to a door (round the ring, along an avenue, across a court), followed one waypoint at a time on
// the hoverboard, and the arrow that points to the next place to go as the map shows it (north up).

export interface Route {
  // Sets off for front `at`.
  to(walker: Walker, at: number): void;
  // Steps along; false once there (or with nowhere to go).
  step(walker: Walker, dt: number): boolean;
  stop(walker: Walker): void;
  going(): boolean;
}

const arrows = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"] as const;

// The arrow from (x, z) toward a point, north up.
export function arrowTo(x: number, z: number, [tx, tz]: Point): string {
  const angle = Math.atan2(tz - z, tx - x);
  const step = Math.round(angle / (Math.PI / 4));
  return pick(arrows, ((step % 8) + 8) % 8);
}

// Which of `fronts` is the shortest walk away, and the arrow toward the first step of the way there.
export function nearest(
  x: number,
  z: number,
  fronts: readonly number[],
): { readonly at: number; readonly arrow: string } {
  let best = pick(fronts, 0);
  let length = Infinity;
  for (const at of fronts) {
    const way = routeTo([x, z], at);
    if (way.length < length) {
      length = way.length;
      best = at;
    }
  }
  const first = pick(routeTo([x, z], best).points, 0);
  return { arrow: arrowTo(x, z, first), at: best };
}

export function createRoute(): Route {
  let points: Point[] = [];
  let rode = false;
  return {
    going: () => points.length > 0,
    step(walker, dt) {
      const next = points[0];
      if (next === undefined) return false;
      if (walkTo(walker, next[0], next[1], dt)) points.shift();
      if (points.length > 0) return true;
      walker.board = rode;
      return false;
    },
    stop(walker) {
      if (points.length > 0) walker.board = rode;
      points = [];
    },
    to(walker, at) {
      if (points.length === 0) rode = walker.board;
      points = routeTo([walker.x, walker.z], at).points;
      walker.board = points.length > 0 || rode;
    },
  };
}
