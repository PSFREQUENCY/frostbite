import type { RunInput, RunRecord } from "@frostbite/game-sdk/run-record";

import { gameId, verifierId, verifierVersion } from "./rules/constants.ts";

// One legal day the verifier is shown with, two of the first morning's three quests and a little more: Rally wakes in his loft in The
// Exchange, walks out into the FREE FROST riot, hears Frost's speech on the steps of the Global DEX, takes his first DUN from the Faucet
// and writes his seed paper (into the freezer), carries a parcel from the courier desk to the yacht club, pays the landlord the rent and
// goes home to bed. Its one milestone is the seed paper's:
// the speech is a quest without one. It is a plain record, not one built with the SDK's recorder, so the published verifier carries only
// the rules. A pair is a heading and the tick it was taken on, a number alone is the tick of an act, and a triple is an answer.
type Step =
  | number
  | readonly [dir: number, tick: number]
  | readonly ["pick", choice: number, tick: number];
const steps: readonly Step[] = [
  [4, 0],
  [-1, 100],
  [0, 100],
  [-1, 296],
  [4, 296],
  [-1, 350],
  [4, 350],
  [-1, 416],
  [8, 416],
  [-1, 709],
  709,
  ["pick", 0, 709],
  ["pick", 0, 709],
  ["pick", 0, 709],
  [0, 709],
  [-1, 1002],
  [12, 1002],
  [-1, 1069],
  [4, 1069],
  [-1, 1124],
  [8, 1124],
  [-1, 1202],
  1202,
  ["pick", 3, 1202],
  [0, 1202],
  [-1, 1280],
  [12, 1280],
  [-1, 1335],
  [4, 1335],
  [-1, 1390],
  [8, 1390],
  [-1, 1545],
  1545,
  [0, 1545],
  [-1, 1700],
  [12, 1700],
  [-1, 1755],
  [12, 1755],
  [-1, 2678],
  [0, 2678],
  [-1, 2732],
  [4, 2732],
  [-1, 3041],
  3041,
  [8, 3041],
  [-1, 3096],
  [12, 3096],
  [-1, 3405],
  [4, 3405],
  [-1, 4329],
  [12, 4329],
  [-1, 4383],
  [8, 4383],
  [-1, 4514],
  4514,
  ["pick", 0, 4514],
  [0, 4514],
  [-1, 4646],
  [4, 4646],
  [-1, 4700],
  [8, 4700],
  [-1, 4896],
  [12, 4896],
  [-1, 5050],
  5050,
  ["pick", 0, 5050],
];

const inputOf = (step: Step): RunInput => {
  if (typeof step === "number") return { data: { tick: step }, type: "act" };
  if (step[0] === "pick")
    return { data: { choice: step[1], tick: step[2] }, type: "pick" };
  return { data: { dir: step[0], tick: step[1] }, type: "move" };
};

export function sampleRun(): RunRecord {
  return {
    claims: ["seed-paper"],
    config: { day: 1, hero: 7 },
    gameId,
    inputs: steps.map(inputOf),
    schemaVersion: 1,
    seed: 20_261_111,
    verifier: verifierId,
    verifierVersion,
  };
}
