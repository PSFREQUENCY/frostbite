import {
  bestLine,
  resultWeight,
  type ResultCard,
} from "@frostbite/game-sdk/guide";

import { legacyOf } from "../rules/score.ts";
import type { World } from "../rules/types.ts";
import { colour } from "./palette.ts";
import type { View } from "./view.ts";

const bits = (value: number): number =>
  (value & 1) +
  ((value >> 1) & 1) +
  ((value >> 2) & 1) +
  ((value >> 3) & 1) +
  ((value >> 4) & 1) +
  ((value >> 5) & 1);

// The card after a chronicle: how it closed, its legacy, the best, what it spanned, and how to begin again. The SDK draws it over the
// screen at the display's pixels.
export const resultOf = (world: World, view: View): ResultCard | null =>
  view.phase === "over"
    ? {
        rows: [
          {
            colour: colour.gold,
            text:
              world.cause === "sealed" ? "CHRONICLE SEALED" : "THE LAST PAGE",
            weight: resultWeight.heading,
          },
          {
            colour: colour.text,
            text: `LEGACY ${String(legacyOf(world))}`,
            weight: resultWeight.detail,
          },
          {
            colour: colour.yellow,
            text: bestLine(view.best, view.newBest),
            weight: resultWeight.line,
          },
          {
            colour: colour.text,
            text: `${String(world.wanderer.generation)} GENERATIONS, ${String(Math.floor(world.week / 52))} YEARS, ${String(bits(world.counters.ages))} AGES`,
            weight: resultWeight.line,
          },
          {
            colour: colour.text,
            text: "ENTER OR TAP TO BEGIN ANEW",
            weight: resultWeight.prompt,
          },
        ],
      }
    : null;
