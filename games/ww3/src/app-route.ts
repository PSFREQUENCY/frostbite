import { mapSize, mapToTown } from "./ui/minimap.ts";
import { routeTo, type Point } from "./world/paths.ts";
import { pick } from "./world/pick.ts";
import { nearestDoor } from "./world/town-map.ts";
import { walkTo, type Walker } from "./world/walker.ts";

// Tap to walk, across the town: the way to a door (round the ring, along an avenue, across a court), followed one waypoint at a time on
// the hoverboard (which the player stays on after, until K), and the arrow that points to the next place to go as the map shows it.

export interface Route {
  // Sets off for front `at`.
  to(walker: Walker, at: number): void;
  // Steps along; false once there (or with nowhere to go).
  step(walker: Walker, dt: number): boolean;
  stop(): void;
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
  return {
    going: () => points.length > 0,
    step(walker, dt) {
      const next = points[0];
      if (next === undefined) return false;
      if (walkTo(walker, next[0], next[1], dt)) points.shift();
      return points.length > 0;
    },
    stop() {
      points = [];
    },
    // Riding there puts the player on the board, and they stay on it (K steps off).
    to(walker, at) {
      points = routeTo([walker.x, walker.z], at).points;
      if (points.length > 0) walker.board = true;
    },
  };
}

// Taps on the small map, while walking in town: the door nearest the spot tapped (the map is drawn round the walker, and may be shown
// stretched).
export function onMapTap(
  map: HTMLElement,
  walker: Walker,
  go: (front: number) => void,
): void {
  map.addEventListener("click", (event) => {
    if (walker.where !== "town") return;
    const box = map.getBoundingClientRect();
    const stretch = box.width > 0 ? mapSize / box.width : 1;
    const [x, z] = mapToTown(
      (event.clientX - box.left) * stretch,
      (event.clientY - box.top) * stretch,
      walker.x,
      walker.z,
    );
    go(nearestDoor(x, z));
  });
}
