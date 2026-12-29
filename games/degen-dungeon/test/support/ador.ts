import { adorMiddle, type Sector } from "../../src/rules/ador.ts";
import { paceOf } from "../../src/rules/move.ts";
import type { createBot } from "./bot.ts";

type Bot = ReturnType<typeof createBot>;
type Leg = readonly ["x" | "z", number];

// The street outside ADOR's doorway, and the atrium's floor just inside it (south of both escalators' feet).
export const adorDoor = { x: 21_100, z: 17_500 };
const atrium = 450;
// From the atrium's south side to the spot in front of each store's doorway, by legs along the axes (centimetres from ADOR's middle):
// round the escalators and the guide desk, never through a wall. The same legs serve the gallery, from the west escalator's top.
const approach: Readonly<Record<Sector, readonly Leg[]>> = {
  0: [
    ["x", 800],
    ["z", 0],
  ],
  1: [
    ["x", 566],
    ["z", 566],
  ],
  2: [["z", 700]],
  3: [
    ["x", -566],
    ["z", 566],
  ],
  4: [
    ["x", -800],
    ["z", 0],
  ],
  5: [
    ["x", -250],
    ["z", -700],
    ["x", -566],
    ["z", -566],
  ],
  6: [
    ["x", -250],
    ["z", -800],
    ["x", 0],
  ],
  7: [
    ["x", 250],
    ["z", -700],
    ["x", 566],
    ["z", -566],
  ],
};
const leg = (bot: Bot, [axis, value]: Leg): void =>
  bot.leg(axis, (axis === "x" ? adorMiddle.x : adorMiddle.z) + value);

// In at ADOR's door, across the atrium and through a ground-floor store's doorway, as far in as the counter allows (or `depth`).
export function intoStore(bot: Bot, sector: Sector, depth = 1_400): void {
  bot.go(adorDoor.x, adorDoor.z);
  bot.leg("z", adorMiddle.z + atrium);
  for (const each of approach[sector]) leg(bot, each);
  bot.hold(sector * 2, Math.ceil((depth - 800) / paceOf(bot.here())));
}
// Back out of the store the bot is in, the same way, to the street outside ADOR's doorway.
export function outOfStore(bot: Bot, sector: Sector, depth = 1_400): void {
  bot.hold(
    (sector * 2 + 8) % 16,
    Math.ceil((depth - 800) / paceOf(bot.here())),
  );
  for (const each of [...approach[sector]].reverse().slice(1)) leg(bot, each);
  bot.leg("z", adorMiddle.z + atrium);
  bot.leg("x", adorMiddle.x);
  bot.leg("z", adorDoor.z);
}
// Up the west escalator to the gallery: walk onto its steps and keep walking, and the steps help.
export function upstairs(bot: Bot): void {
  bot.go(adorDoor.x, adorDoor.z);
  bot.leg("z", adorMiddle.z + atrium);
  bot.leg("x", adorMiddle.x - 495);
  bot.leg("z", adorMiddle.z - 560);
}
// From the gallery's north side down the east escalator to the atrium floor.
export function downstairs(bot: Bot): void {
  bot.leg("z", adorMiddle.z - 700);
  bot.leg("x", adorMiddle.x + 495);
  bot.leg("z", adorMiddle.z + atrium);
}
// A gallery store's doorway and in, from the west escalator's top (the gallery's own walkway round the rail).
export function intoGalleryStore(bot: Bot, depth = 1_400): void {
  bot.leg("z", adorMiddle.z - 700);
  bot.leg("x", adorMiddle.x);
  bot.leg("z", adorMiddle.z - 800);
  bot.hold(12, Math.ceil((depth - 800) / paceOf(bot.here())));
}
