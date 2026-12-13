import type { EffectName } from "./audio.ts";
import type { Entry, EntryKind } from "./rules/types.ts";

// What the player hears for what just happened, as a pure function of the ledger entries a choice wrote: the heaviest kind of moment wins,
// so a deed that sets off a raid sounds like the raid. One sound per choice; a choice that wrote nothing (a look, a step) is a footstep,
// and a walk over the land (a travel or a journey, by its kind) is the wind.
const sounds: Partial<Record<EntryKind, readonly [EffectName, number]>> = {
  age: ["age", 10],
  "bandit-rise": ["heartbeat", 8],
  bribe: ["coin", 3],
  caught: ["fail", 5],
  "climb-fail": ["fail", 7],
  defection: ["dark", 6],
  "drove-out": ["bless", 6],
  famine: ["dark", 6],
  golden: ["bless", 7],
  "inherit-grudge": ["heartbeat", 7],
  lost: ["fail", 9],
  mended: ["bless", 8],
  "need-met": ["bless", 5],
  offer: ["bless", 3],
  protect: ["bless", 3],
  "pupil-rise": ["bless", 7],
  raid: ["dark", 5],
  relic: ["bless", 8],
  robbed: ["fail", 6],
  sabotage: ["dark", 6],
  silence: ["refuse", 6],
  steal: ["coin", 3],
  summit: ["summit", 9],
  teach: ["bless", 3],
  threaten: ["dark", 4],
  trade: ["coin", 2],
};

export function soundFor(news: readonly Entry[], kind: string): EffectName {
  const walked = kind === "travel" || kind === "journey";
  let best: readonly [EffectName, number] = [walked ? "wind" : "step", 0];
  for (const entry of news) {
    const sound = sounds[entry.kind];
    if (sound !== undefined && sound[1] > best[1]) best = sound;
  }
  return best[0];
}
