import type { Person, Verb, World } from "../rules/types.ts";
import {
  archonSystemPrompt,
  archonTurnPrompt,
  localArchon,
  parseArchonReply,
  type Sigil,
} from "./archonAgent.ts";
import {
  chroniclerPrompt,
  localChronicle,
  parseChronicle,
  type Chronicle,
} from "./chronicler.ts";
import { npcSystemPrompt, npcTurnPrompt, parseNpcReply } from "./npcAgent.ts";
import { speak, type Speech } from "./speech.ts";

// The Voice: who speaks for the people, the Chronicler and the Archons. The local voice is always there and needs nothing; a model voice
// asks a language model through `complete` and falls back to the local voice for anything that fails, is late or does not parse. The game's
// frame has no network, so today the page speaks with the local voice; `modelVoice` is ready for the day the platform offers a model call.
export interface ArchonWords {
  readonly sigils: readonly Sigil[];
  readonly stance: number | null;
  readonly utterance: string;
}

export interface Voice {
  archon(world: World, said: string): Promise<ArchonWords>;
  chronicle(world: World, since: number): Promise<Chronicle>;
  person(
    world: World,
    person: Person,
    verb: Verb,
    said: string,
  ): Promise<Speech>;
}

export const localVoice: Voice = {
  archon: (world) => Promise.resolve({ ...localArchon(world), stance: null }),
  chronicle: (world, since) => Promise.resolve(localChronicle(world, since)),
  person: (world, person, verb) => Promise.resolve(speak(world, person, verb)),
};

export interface CompleteRequest {
  readonly maxTokens: number;
  readonly system: string;
  readonly user: string;
}
export type Complete = (request: CompleteRequest) => Promise<string>;

const stanceIndex = { burn: 1, hold: 0, offer: 3, release: 2 } as const;

export function modelVoice(
  complete: Complete,
  fallback: Voice = localVoice,
): Voice {
  const ask = (request: CompleteRequest): Promise<string | null> =>
    complete(request).catch(() => null);
  return {
    async archon(world, said) {
      const local = await fallback.archon(world, said);
      const communion = world.communion;
      if (communion === null) return local;
      const raw = await ask({
        maxTokens: 200,
        system: archonSystemPrompt(communion.archon),
        user: archonTurnPrompt(world, said),
      });
      const reply = raw === null ? null : parseArchonReply(raw);
      if (reply === null) return local;
      return {
        sigils: local.sigils,
        stance: reply.stance === null ? null : stanceIndex[reply.stance],
        utterance: reply.utterance,
      };
    },
    async chronicle(world, since) {
      const raw = await ask({
        maxTokens: 300,
        system: "",
        user: chroniclerPrompt(world, since),
      });
      return (
        (raw === null ? null : parseChronicle(raw)) ??
        fallback.chronicle(world, since)
      );
    },
    async person(world, person, verb, said) {
      const raw = await ask({
        maxTokens: 200,
        system: npcSystemPrompt(world, person),
        user: npcTurnPrompt(world, person, said),
      });
      const reply = raw === null ? null : parseNpcReply(raw);
      return reply === null
        ? fallback.person(world, person, verb, said)
        : { spoken: reply.spoken, thought: reply.thought };
    },
  };
}
