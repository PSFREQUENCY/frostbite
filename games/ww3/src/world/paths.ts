import { court, courts, doorAt, fronts, plaza, walkable } from "./town-map.ts";
import { pick } from "./pick.ts";

// Finding the way across town, for tap-to-walk: a few waypoints (round the ring road, out along each avenue to its court's middle, and
// in front of every door) joined where a walker can go straight between them, and the shortest way through them from where the player
// stands to a door.

export type Point = readonly [number, number];

const ringSteps = 12;
const nodes: Point[] = [];
const links: number[][] = [];
const add = (point: Point): number => {
  nodes.push(point);
  links.push([]);
  return nodes.length - 1;
};
const join = (a: number, b: number): void => {
  pick(links, a).push(b);
  pick(links, b).push(a);
};
const ringAt = (step: number): Point => {
  const angle = -Math.PI / 2 + (step * Math.PI * 2) / ringSteps;
  return [Math.cos(angle) * plaza.ring, Math.sin(angle) * plaza.ring];
};
for (let step = 0; step < ringSteps; step += 1) add(ringAt(step));
for (let step = 0; step < ringSteps; step += 1)
  join(step, (step + 1) % ringSteps);
const middles = courts.map((one, at) => {
  const entry = add([
    Math.cos(one.angle) * (court.far - court.walk + 1),
    Math.sin(one.angle) * (court.far - court.walk + 1),
  ]);
  join(at * 2, entry);
  const middle = add([one.x, one.z]);
  join(entry, middle);
  return middle;
});
const doors = fronts.map((front, at) => {
  const door = add(doorAt(at));
  join(pick(middles, front.court), door);
  return door;
});

const distance = (a: Point, b: Point): number =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

// Whether a walker can go straight from `a` to `b`.
export function clear(a: Point, b: Point): boolean {
  const steps = Math.max(1, Math.ceil(distance(a, b) / 0.8));
  for (let step = 0; step <= steps; step += 1) {
    const t = step / steps;
    if (!walkable(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
      return false;
  }
  return true;
}

// The way from `from` to the door of front `at`: the points to walk to in turn (the door last), and how far it is.
export function routeTo(
  from: Point,
  at: number,
): { readonly points: Point[]; readonly length: number } {
  const goal = pick(doors, at);
  const target = pick(nodes, goal);
  if (clear(from, target))
    return { length: distance(from, target), points: [target] };
  const best = nodes.map(() => Infinity);
  const back = nodes.map(() => -1);
  const open: number[] = [];
  nodes.forEach((node, index) => {
    if (clear(from, node)) {
      best[index] = distance(from, node);
      open.push(index);
    }
  });
  while (open.length > 0) {
    open.sort((a, b) => pick(best, a) - pick(best, b));
    const here = pick(open.splice(0, 1), 0);
    for (const next of pick(links, here)) {
      const through =
        pick(best, here) + distance(pick(nodes, here), pick(nodes, next));
      if (through < pick(best, next)) {
        best[next] = through;
        back[next] = here;
        open.push(next);
      }
    }
  }
  const points: Point[] = [];
  for (let step = goal; step >= 0; step = pick(back, step))
    points.unshift(pick(nodes, step));
  return { length: pick(best, goal), points };
}
