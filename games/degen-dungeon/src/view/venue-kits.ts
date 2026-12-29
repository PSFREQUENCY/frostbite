import type { Venue, VenueKind } from "../rules/venues.ts";
import type { Handle, Props } from "./props.ts";

// What is inside each landmark, placed round its middle (metres): `a` across the floor, `b` toward the doorway, `y` up. Everything is
// rounded where it can be: pills, discs, balls, rings and posts. Handles come back for what moves or changes colour at night.
export interface Inside {
  readonly beams: Handle[];
  readonly lights: Handle[];
}
export type Place = (
  a: number,
  b: number,
  y: number,
) => readonly [number, number, number];

const neon = [
  "#ff3df2",
  "#5beac6",
  "#ffd166",
  "#6aa8ff",
  "#ff8a5b",
  "#7be36b",
] as const;
export const tint = (index: number): string =>
  neon[Math.abs(index) % neon.length] ?? "#ffffff";
// Points round a circle of `radius` metres, from `from` to `to` (radians, 0 toward the doorway), `count` of them, with their angle.
const around = (
  count: number,
  radius: number,
  from = 0,
  to = Math.PI * 2,
): (readonly [number, number, number])[] =>
  Array.from({ length: count }, (_, index) => {
    const angle = from + ((to - from) * (index + 0.5)) / count;
    return [Math.sin(angle) * radius, Math.cos(angle) * radius, angle] as const;
  });

export function furnish(kind: VenueKind, at: Place, props: Props): Inside {
  const inside: Inside = { beams: [], lights: [] };
  const put = (
    shape: Parameters<Props["add"]>[0],
    [a, b, y]: readonly [number, number, number],
    size: readonly [number, number, number],
    colour: string,
    glow = false,
    turn: readonly [number, number, number] = [0, 0, 0],
  ): Handle => props.add(shape, at(a, b, y), size, colour, glow, turn);
  // A modelled thing facing the doorway, or turned from it.
  const stand = (
    name: Parameters<Props["model"]>[0],
    a: number,
    b: number,
    paint?: string,
    turned = 0,
    y = 0,
    size = 1,
  ): void => {
    const [x, up, z] = at(a, b, y);
    const [, , ahead] = at(a, b + 1, y);
    props.model(
      name,
      [x, up, z],
      (ahead > z ? 0 : Math.PI) + turned,
      paint,
      size,
    );
  };
  const lit = (handle: Handle): void => void inside.lights.push(handle);
  switch (kind) {
    case "club":
      for (let row = -2; row <= 2; row += 1)
        for (let col = -2; col <= 2; col += 1)
          lit(
            put(
              "disc",
              [col * 2.1, row * 2.1, 0.06],
              [1.9, 1, 1.9],
              tint(row + col),
              true,
            ),
          );
      stand("djdeck", 0, -11, "#ff4fa3");
      lit(put("ball", [0, 0, 7.5], [1.4, 1.4, 1.4], "#f4f8ff", true));
      for (const [a, b, angle] of around(9, 14, 0.9, Math.PI * 2 - 0.9))
        stand("booth", a, b, "#5a2478", angle + Math.PI);
      for (let k = 0; k < 3; k += 1)
        inside.beams.push(
          put("cone", [-6 + k * 6, -6, 4], [1.6, 8, 1.6], tint(k), true),
        );
      return inside;
    case "cinema":
      lit(put("box", [0, -15.5, 5], [24, 9, 0.3], "#6aa8ff", true));
      for (let row = 0; row < 5; row += 1)
        for (let col = -4; col <= 4; col += 1)
          stand("seat", col * 1.4, -6 + row * 2.4, "#9c1f33", Math.PI);
      for (const a of [-7.5, 7.5])
        for (let k = 0; k < 4; k += 1)
          put(
            "ball",
            [a, -6 + k * 3, 0.15],
            [0.25, 0.25, 0.25],
            "#ffd166",
            true,
          );
      return inside;
    case "dome":
      for (const [a, b, angle] of around(8, 10))
        stand("vrpod", a, b, "#4a5ccf", angle + Math.PI);
      lit(put("ball", [0, 0, 3.5], [3, 3, 3], "#5beac6", true));
      put("ring", [0, 0, 0.1], [14, 14, 14], "#5beac6", true, [
        Math.PI / 2,
        0,
        0,
      ]);
      return inside;
    case "arcade":
      for (let row = -1; row <= 1; row += 1)
        for (let col = -3; col <= 3; col += 1)
          stand("cabinet", col * 2.1, row * 5, tint(row * 7 + col));
      stand("counter", 0, -12.5, "#3a2a6e");
      return inside;
    case "gallery":
      // The art on the walls and the easel at the back are `gallery-art.ts`'s; four plinths with glowing sculptures stand clear of the easel.
      for (const [k, [a, b]] of around(4, 7).entries()) {
        stand("plinth", a, b);
        stand("knot", a, b, tint(k), k, 1.2);
      }
      return inside;
    case "museum": {
      const plinths = around(6, 9);
      for (const [a, b] of plinths) stand("plinth", a, b, undefined, 0, 0, 1.5);
      const [first = [0, 0], pizza = [0, 0], bronze = [0, 0]] = plinths;
      lit(
        put("box", [first[0], first[1], 2.7], [1.4, 1.4, 1.4], "#e0b341", true),
      );
      put("disc", [pizza[0], pizza[1], 1.83], [1.8, 1, 1.8], "#ff8a5b");
      stand("knot", bronze[0], bronze[1], "#b0603e", 0, 1.8, 1.4);
      put("box", [0, -16, 4], [14, 5, 0.3], "#5d6470");
      return inside;
    }
    case "library":
      for (const [a, b, angle] of around(18, 15.4, 0.7, Math.PI * 2 - 0.7))
        stand("bookcase", a, b, undefined, angle + Math.PI);
      for (const [a, b] of around(4, 7)) stand("readingtable", a, b);
      stand("readingtable", 0, 0);
      stand("chandelier", 0, 0, undefined, 0, 5.4, 2.2);
      return inside;
    case "bank":
      // The exchange desk where the teller works (the trading floor itself is `dex-floor.ts`), and gold bars under the big board.
      stand("counter", -2.1, -8.4, "#7a5a24");
      stand("counter", 2.1, -8.4, "#7a5a24");
      for (let k = 0; k < 6; k += 1)
        put("box", [-2.5 + k, -14, 0.2], [0.8, 0.35, 0.4], "#e0b341", true);
      return inside;
    case "store":
      // ADOR's stores are the mall's own (`mall.ts`).
      return inside;
    case "records":
      stand("djdeck", 0, -8, "#5aa8ff");
      stand("sofa", -8, -2, "#5a2478", Math.PI / 2);
      stand("sofa", 8, -2, "#5a2478", -Math.PI / 2);
      for (let k = 0; k < 7; k += 1)
        lit(
          put("disc", [-9 + k * 3, -17.6, 3.2], [2.4, 1, 2.4], tint(k), true, [
            Math.PI / 2,
            0,
            0,
          ]),
        );
      return inside;
    case "studio":
      for (const a of [-5, 5]) stand("ringlight", a, -6, undefined, Math.PI);
      stand("rug", 0, -9.6, "#2f5d8a", 0, 0, 1.6);
      stand("sofa", 0, -10.6, "#c8502f");
      stand("coffeetable", 0, -8.6, undefined, 0, 0.05);
      stand("plant", -2.6, -10.8, "#d9d4c8");
      stand("plant", 2.6, -10.8, "#d9d4c8");
      stand("camera", 0, 2, undefined, Math.PI);
      lit(put("pill", [0, -16, 5], [5, 1.4, 0.3], "#ff3b3b", true));
      return inside;
    case "skate":
      stand("skatefloor", 0, 0);
      for (const side of [-1, 1]) {
        stand("quarterpipe", 0, side * 14.4, undefined, side > 0 ? Math.PI : 0);
        stand("grindrail", side * 12, 0, undefined, Math.PI / 2);
      }
      return inside;
    case "park":
      // The green itself is `venues.ts`\'s (`ground/grass.ts`); benches face its pond.
      for (const [a, b, angle] of around(6, 8.2))
        stand("bench", a, b, undefined, angle);
      return inside;
  }
}

// Whether a landmark is open to the sky (no round hall).
export const openAir = (venue: Venue): boolean => venue.door === null;
