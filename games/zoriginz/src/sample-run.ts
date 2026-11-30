import type { RunRecord } from "@frostbite/game-sdk/run-record";

import { gameId, verifierId, verifierVersion } from "./rules/constants.ts";

// One legal run the verifier is shown with: a whole chronicle played by the tests' rogue on one seed, 240 years long. The house digs its
// village a tunnel from the well to the fields, brings down a work, sets the village's bandits against it and watches them find it empty,
// and its heirs reopen the tunnel and keep it. It is a plain record, not one built with the SDK's recorder, so the published verifier
// carries only the rules and not the recorder's schema library. Each input is written short: d digs; w and s, y or D waits a season,
// year or decade; t and a direction travels; a, a deed's letter, a good's letter if a trade, and a target acts.
const played = `
d d d d ap-7 ap-7 d ap-7 ap-7 d ap-7 d ap-7 ap-7 d aS-1 ws aT4 aT5 aT6 ws aT0 aT1 aT2 ws aT5 aT6 aT7 ws aT1 aT2 aT4
ws aT6 aT7 aT0 ws aT2 aT4 aT5 af1 aT1 aT2 aT3 ws af2 wD af3 wD af4 wD af2 wD af3 wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7
ap-7 d wD d wD ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7
ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 d
wD d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7
ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 d wD d wD ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7
ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 d wD d
wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 d wD ap-7 ap-7 ap-7 ap-7 ap-7 ap-7 d wD`;

const verbs: Readonly<Record<string, string>> = {
  S: "sabotage",
  T: "threaten",
  b: "bribe",
  e: "teach",
  f: "offer",
  o: "observe",
  p: "protect",
  r: "trade",
  s: "steal",
};
const goodsByLetter: Readonly<Record<string, string>> = {
  I: "pitons",
  L: "lantern",
  P: "provisions",
  R: "rope",
  W: "warmth",
};
const spans: Readonly<Record<string, string>> = {
  D: "decade",
  s: "season",
  y: "year",
};

// One short input, read back into the shape the rules take.
export function readInput(token: string): {
  readonly data: Record<string, number | string>;
  readonly type: string;
} {
  const head = token.slice(0, 1);
  const rest = token.slice(1);
  if (head === "d") return { data: {}, type: "dig" };
  if (head === "w")
    return { data: { span: spans[rest] ?? "season" }, type: "wait" };
  if (head === "t") return { data: { dir: Number(rest) }, type: "travel" };
  if (head === "c")
    return { data: { dir: rest === "+" ? 1 : -1 }, type: "climb" };
  if (head === "m") return { data: { answer: Number(rest) }, type: "commune" };
  const verb = verbs[rest.slice(0, 1)] ?? "observe";
  const good = goodsByLetter[rest.slice(1, 2)];
  return {
    data: {
      good: good ?? "",
      target: Number(rest.slice(good === undefined ? 1 : 2)),
      verb,
    },
    type: "act",
  };
}

export function sampleRun(): RunRecord {
  return {
    claims: [
      "wheel-turns",
      "first-stretch",
      "first-deed",
      "the-long-way",
      "ash-on-the-wind",
      "old-debts",
      "empty-houses",
      "debt-repaid",
      "decade-gone",
      "line-continues",
      "old-tunnel",
      "long-count",
      "third-of-the-line",
    ],
    config: {},
    gameId,
    inputs: played.trim().split(/\s+/).map(readInput),
    schemaVersion: 1,
    seed: 20_261_124,
    verifier: verifierId,
    verifierVersion,
  };
}
