import { ticksPerSecond } from "../rules/constants.ts";
import { heroes } from "../rules/heroes.ts";
import { powerOf, powerReady } from "../rules/powers.ts";
import { flies, type DayState } from "../rules/types.ts";
import { powerNames } from "../script/powers.ts";
import { useOf } from "./hud.ts";

// What the player can do now, for the buttons drawn on the picture (`deck.ts`): what is worth pressing right here (`hot`), and the ways of
// moving and the powers they always have. Every one names its key, or the button of the controller in hand.
export type Doing =
  | "act"
  | "bag"
  | "crawl"
  | "down"
  | "duck"
  | "jump"
  | "look"
  | "move"
  | "pause"
  | "power"
  | "run"
  | "shoot"
  | "up";
export interface Prompt {
  readonly doing: Doing;
  readonly on?: boolean;
  readonly words: string;
}
export type Hand = "keys" | "nintendo" | "playstation" | "xbox";

const names: Readonly<
  Record<Doing, readonly [string, string, string, string]>
> = {
  act: ["E", "A", "✕", "B"],
  bag: ["B", "Y", "△", "X"],
  crawl: ["Z", "L3", "L3", "LS"],
  down: ["F", "LT", "L2", "ZL"],
  duck: ["C", "R3", "R3", "RS"],
  jump: ["Space", "X", "□", "Y"],
  look: ["V", "View", "Create", "−"],
  move: ["WASD", "Stick", "Stick", "Stick"],
  pause: ["P", "Menu", "Options", "+"],
  power: ["Q", "RB", "R1", "R"],
  run: ["Shift", "LB", "L1", "L"],
  shoot: ["G", "G", "G", "G"],
  up: ["R", "RT", "R2", "ZR"],
};
const hands: readonly Hand[] = ["keys", "xbox", "playstation", "nintendo"];
export const keyOf = (doing: Doing, hand: Hand): string =>
  names[doing][hands.indexOf(hand)] ?? names[doing][0];
// Whose controller it is, by what it says of itself.
export const handOf = (id: string): Hand =>
  /playstation|dualsense|dualshock|054c/iu.test(id)
    ? "playstation"
    : /nintendo|switch|joy-con|057e/iu.test(id)
      ? "nintendo"
      : "xbox";

const first = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

export function hotFor(
  day: DayState,
  lifts: { readonly down: boolean; readonly up: boolean },
): readonly Prompt[] {
  if (day.talk !== null) return [];
  const hot: Prompt[] = [];
  const use = useOf(day);
  if (use !== null) hot.push({ doing: "act", words: first(use) });
  const flying = flies(day.ride);
  if (lifts.up)
    hot.push({
      doing: "up",
      words: flying ? "Rise" : day.level > 0 ? "Climb higher" : "Climb",
    });
  if (lifts.down)
    hot.push({
      doing: "down",
      words: flying
        ? "Come down"
        : day.flat === null
          ? "Climb down"
          : "Out of the window",
    });
  if (day.gun && day.form >= 0)
    hot.push({ doing: "shoot", words: "Fire the freeze ray" });
  return hot;
}

// What the jump does on a board: a pop, turned under the feet by asking again; or, off a lip, a grab, and round again.
const skateJump = (day: DayState): string =>
  day.air === null ? "Ollie (twice: flip)" : "Grab, then spin";

export function alwaysFor(day: DayState): readonly Prompt[] {
  const walking = day.ride === "foot";
  const left = Math.ceil(day.vision / ticksPerSecond);
  const skating = day.ride === "board";
  return [
    { doing: "move", words: walking ? "Move" : skating ? "Skate" : "Drive" },
    ...(walking
      ? ([
          { doing: "run", on: day.gait === 1, words: "Run" },
          { doing: "jump", words: "Jump" },
          { doing: "duck", on: day.gait === 2, words: "Duck" },
          { doing: "crawl", on: day.gait === 3, words: "Crawl" },
        ] as const)
      : skating
        ? ([
            { doing: "run", on: day.gait === 1, words: "Push hard" },
            { doing: "jump", words: skateJump(day) },
            { doing: "duck", on: day.gait === 2, words: "Tuck" },
          ] as const)
        : []),
    {
      doing: "power",
      on: powerReady(day),
      words: powerNames[powerOf(day.hero)],
    },
    { doing: "look", on: day.looking, words: `Frost vision ${String(left)}s` },
    { doing: "bag", words: "Backpack" },
    { doing: "pause", words: "Pause" },
  ];
}

// Who is speaking in the box, by the hero played.
export const speakerOf = (day: DayState): string =>
  heroes[day.hero]?.name ?? "";
