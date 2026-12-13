import type { JsonValue } from "@frostbite/game-sdk/protocol";
import {
  createRunRecorder,
  type RunRecord,
} from "@frostbite/game-sdk/run-record";

import type { Act } from "./rules/acts.ts";
import {
  gameId,
  verifierId,
  verifierVersion,
  type Span,
} from "./rules/constants.ts";
import { zoriginzRules } from "./rules/index.ts";
import type { Entry, World } from "./rules/types.ts";

export type Outcome =
  { readonly ok: true } | { readonly ok: false; readonly reason: string };

// One chronicle as the player plays it. The page calls a method for each choice; the rules decide what is legal, and the choices they accept
// are written into the run record in order. There is no clock here: a choice is a move, and its weeks pass inside the rules.
export interface RunSession {
  act(deed: Act): Outcome;
  climb(dir: 1 | -1): Outcome;
  commune(answer: number): Outcome;
  // Digs a stretch of the village tunnel where the wanderer is.
  dig(): Outcome;
  // The milestones the chronicle has earned so far.
  earned(): readonly string[];
  // Walks on a stretch at a time while `next` names a way (one of the eight), as one choice: each stretch is recorded as its own travel,
  // and the news is all the walk wrote. A stretch the rules refuse ends the walk; refused at the first, the journey is refused.
  journey(next: (world: World) => number | null): Outcome;
  // What the last accepted choice wrote in the ledger, oldest first.
  news(): readonly Entry[];
  // Seals the chronicle if it is still open and returns its record.
  record(): RunRecord;
  seal(): Outcome;
  state(): World;
  travel(dir: number): Outcome;
  wait(span: Span): Outcome;
}

export interface RunSessionOptions {
  // Called once for each milestone the chronicle earns, as soon as the choice that earned it.
  readonly onEarned?: (milestone: string) => void;
  readonly seed: number;
}

export function createRunSession(options: RunSessionOptions): RunSession {
  const started = zoriginzRules.init(options.seed, {});
  if (!started.ok) throw new Error(started.reason);
  let state = started.state;
  let news: readonly Entry[] = [];
  const announced = new Set<string>();
  const recorder = createRunRecorder({
    config: {},
    gameId,
    seed: options.seed,
    verifier: verifierId,
    verifierVersion,
  });

  function apply(type: string, data: JsonValue): Outcome {
    const before = state.nextEntry;
    const stepped = zoriginzRules.step(state, { data, type });
    if (!stepped.ok) return stepped;
    recorder.input(type, data);
    state = stepped.state;
    news = state.ledger.filter((entry) => entry.id >= before);
    for (const milestone of zoriginzRules.earned(state)) {
      if (announced.has(milestone)) continue;
      announced.add(milestone);
      options.onEarned?.(milestone);
    }
    return { ok: true };
  }

  const seal = (): Outcome => (state.ended ? { ok: true } : apply("end", {}));

  function journey(next: (world: World) => number | null): Outcome {
    const first = state.nextEntry;
    let walked = 0;
    for (let dir = next(state); dir !== null; dir = next(state)) {
      const outcome = apply("travel", { dir });
      if (!outcome.ok) {
        if (walked === 0) return outcome;
        break;
      }
      walked += 1;
    }
    if (walked === 0) return { ok: false, reason: "there is no way to walk" };
    news = state.ledger.filter((entry) => entry.id >= first);
    return { ok: true };
  }

  return {
    act: (deed) =>
      apply("act", { good: deed.good, target: deed.target, verb: deed.verb }),
    climb: (dir) => apply("climb", { dir }),
    commune: (answer) => apply("commune", { answer }),
    dig: () => apply("dig", {}),
    earned: () => zoriginzRules.earned(state),
    journey,
    news: () => news,
    record() {
      seal();
      return recorder.finish(zoriginzRules.earned(state));
    },
    seal,
    state: () => state,
    travel: (dir) => apply("travel", { dir }),
    wait: (span) => apply("wait", { span }),
  };
}
