import type { DayState } from "../rules/types.ts";
import type { SceneName } from "../script/scenes.ts";
import type { Expression } from "./people/body/face.ts";
import type { MoveName } from "./people/body/moves.ts";
import type { PersonId } from "./people/town.ts";
import { spotNamed } from "../rules/places.ts";
import { standAt } from "./stand.ts";
import type { Candidate } from "./townsfolk.ts";
import { hillAt } from "./hill.ts";

// Three of the people in front of the Global DEX on the first morning, right at the foot of the steps: real people whose faces the camera
// finds while Frost speaks. They shout with everyone else until he does; then they listen, each in their own way, and by the end they are
// cheering. Nobody else of the riot stands where they do (`crowd.ts`).
export const fans: readonly {
  readonly id: string;
  readonly person: PersonId;
  readonly x: number;
  readonly z: number;
}[] = [
  { id: "fan-0", person: "ama", x: 142.6, z: 184.3 },
  { id: "fan-1", person: "conor", x: 145.4, z: 184.8 },
  { id: "fan-2", person: "priya", x: 148.2, z: 184.1 },
];
// The way Frost faces on the steps: out over the street, a little toward where most of them stand (radians from east toward south).
export const speaksTo = -1.2;

// How the crowd is: loud, hushed to listen, or cheering.
export type Mood = "cheer" | "hush" | "loud";
export const speeching = (state: Pick<DayState, "talk">): boolean =>
  state.talk?.startsWith("speech") ?? false;
export function moodOf(
  state: Pick<DayState, "talk">,
  scene: SceneName | null,
  shot: number,
): Mood {
  if (scene === "speech")
    return shot < 1 ? "loud" : shot > 7 ? "cheer" : "hush";
  if (scene === "speech-done") return "cheer";
  return state.talk === "speech-3"
    ? "cheer"
    : speeching(state)
      ? "hush"
      : "loud";
}

type Way = readonly [feels: Expression, moving: MoveName | null];
const ways: Readonly<Record<Mood, readonly [Way, Way, Way]>> = {
  cheer: [
    ["open", "cheer"],
    ["smile", "waveGlad"],
    ["open", "praise"],
  ],
  hush: [
    ["worry", null],
    ["calm", null],
    ["smile", null],
  ],
  loud: [
    ["open", "stamp"],
    ["open", "cheer"],
    ["open", "jacks"],
  ],
};
// Frost and the three of them as they are drawn while the riot is out; none of them once it is over.
export function gathered(state: DayState, mood: Mood): readonly Candidate[] {
  if (state.day !== 1 || state.done.includes("speech")) return [];
  const spot = spotNamed("frost");
  if (spot === undefined) return [];
  const { x, z } = standAt(spot);
  const y = hillAt(x, z);
  const said = mood !== "loud";
  return [
    {
      face: {
        x: x + Math.cos(speaksTo) * 9,
        y: y - 0.12,
        z: z + Math.sin(speaksTo) * 9,
      },
      feels: mood === "cheer" ? "smile" : "calm",
      first: true,
      id: "frost",
      moving: said ? (mood === "cheer" ? "waveSteady" : "answer") : null,
      talking: said,
      x,
      y,
      z,
    },
    ...fans.map((fan, k): Candidate => {
      const [feels, moving] = ways[mood][k] ?? ways[mood][0];
      return {
        ...fan,
        face: { x, y: y + 0.1, z },
        feels,
        first: true,
        moving,
        talking: false,
        y: hillAt(fan.x, fan.z),
      };
    }),
  ];
}
