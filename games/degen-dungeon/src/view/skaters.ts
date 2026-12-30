import { bowl, parkMiddle, pipes, rollers } from "../rules/skate-park.ts";
import { coats, skins } from "./insider-looks.ts";
import type { Plan } from "./insider-plans.ts";

// The skate park's regulars: two carving round the bowl, one in each of the lower half pipes from wall to wall, two on the rollers, and
// three on the bowl's deck to watch.
export function skaters(place: number): readonly Plan[] {
  const at = (x: number, z: number) => ({
    x: (parkMiddle.x + x) / 100,
    z: (parkMiddle.z + z) / 100,
  });
  const make = (k: number, more: Partial<Plan>): Plan => ({
    bag: false,
    coat: coats[(k * 3) % coats.length] ?? "#5beac6",
    doing: "skate",
    face: 0,
    pace: 5,
    phase: k * 1.7,
    place,
    r: 0,
    rise: 0,
    skin: skins[k % skins.length] ?? "#8d5524",
    to: [0, 0],
    y: 0,
    ...at(0, 0),
    ...more,
  });
  return [
    ...[0, Math.PI].map((phase, k) =>
      make(k, { ...at(bowl.x, bowl.z), phase, r: 5.95, rolls: true }),
    ),
    ...pipes.slice(0, 2).map((pipe, k) => {
      const wide = pipe.flat + pipe.curve.wide * 0.72;
      const z = pipe.z + (k === 0 ? 120 : -230);
      const end = at(pipe.x + wide, z);
      return make(k + 2, {
        ...at(pipe.x - wide, z),
        pace: 4.4,
        rolls: true,
        to: [end.x, end.z],
      });
    }),
    ...[-90, 90].map((aside, k) => {
      const end = at(rollers.x + 800, rollers.z + aside);
      return make(k + 4, {
        ...at(rollers.x - 780, rollers.z + aside),
        pace: 4.2,
        phase: k,
        to: [end.x, end.z],
      });
    }),
    ...[0.4, 1.1, 5.2].map((angle, k) =>
      make(k + 6, {
        ...at(bowl.x + Math.sin(angle) * 780, bowl.z + Math.cos(angle) * 780),
        doing: k === 1 ? "trade" : "stand",
        face: angle + Math.PI,
        pace: 0,
      }),
    ),
  ];
}
