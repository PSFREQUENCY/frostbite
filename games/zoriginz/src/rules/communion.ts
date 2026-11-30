import { directiveName } from "./directives.ts";
import { isConsequence, record } from "./ledger.ts";
import type { Entry, EntryKind, World } from "./types.ts";
import { improve } from "./wanderer.ts";

// Psychic Communion with an Archon, the rules half (what is asked, and what the answers come to). The Archon asks three things: what the
// wanderer's heaviest deed means to them now, what to make of the heaviest thing their deeds set moving, and what the world should become.
// Each answer is a stance: 0 Hold (keep, remember, bind), 1 Burn (change, seize, ignite), 2 Release (forgive, let go, dissolve), or 3
// Offer (give up an heirloom, the one sacrifice an Archon weighs above words). Resonance is sincerity (an answer true to the nature of
// what was asked about), affinity (an answer in the Archon's own domain), sacrifice, and the shape of the life lived. The Archon then
// sets its greater age, its lesser age, or nothing. A model may phrase the Archon's words and read a player's free text as a stance; it
// never decides any of this.
export const stances = ["hold", "burn", "release", "offer"] as const;
export type Stance = (typeof stances)[number];

// Obsidian Echoes holds (Memory and Law), Solar Ash burns (Will and Entropy), Verdant Whisper releases (Emptiness and Flux). Each fears
// one stance: law fears fire, will fears letting go, flux fears clinging.
export const affinityOf = (archon: number): number => archon;
export const fearOf = (archon: number): number => [1, 2, 0][archon] ?? 1;

const burns: ReadonlySet<EntryKind> = new Set<EntryKind>([
  "bandit-rise",
  "bribe",
  "caught",
  "defection",
  "drove-out",
  "famine",
  "inherit-grudge",
  "raid",
  "robbed",
  "sabotage",
  "steal",
  "threaten",
]);
const holds: ReadonlySet<EntryKind> = new Set<EntryKind>([
  "golden",
  "protect",
  "pupil-rise",
  "raised",
  "rebuilt",
  "teach",
  "trade",
]);

// The nature of what happened: 0 hold, 1 burn, 2 release.
export const natureOf = (kind: EntryKind): number =>
  burns.has(kind) ? 1 : holds.has(kind) ? 0 : 2;

const deedWeight: Partial<Record<EntryKind, number>> = {
  bribe: 4,
  caught: 5,
  "need-met": 7,
  offer: 3,
  protect: 4,
  sabotage: 9,
  steal: 5,
  teach: 7,
  threaten: 6,
  trade: 1,
};
const echoWeight: Partial<Record<EntryKind, number>> = {
  "bandit-rise": 9,
  defection: 5,
  famine: 5,
  golden: 6,
  "inherit-grudge": 8,
  mended: 8,
  "pupil-rise": 8,
  raid: 3,
  raised: 4,
  rebuilt: 4,
  relic: 7,
  stranger: 3,
};

// The heaviest entry by these weights (the latest of equals), or -1.
function heaviest(
  entries: readonly Entry[],
  weights: Partial<Record<EntryKind, number>>,
): number {
  let best = -1;
  let weight = 0;
  for (const entry of entries) {
    const w = weights[entry.kind] ?? 0;
    if (w > 0 && w >= weight) {
      best = entry.id;
      weight = w;
    }
  }
  return best;
}

export function startCommunion(world: World, archon: number): void {
  const deeds = heaviest(world.ledger, deedWeight);
  const echoes = heaviest(
    world.ledger.filter(
      (entry) => isConsequence(entry.kind) && entry.cause >= 0,
    ),
    echoWeight,
  );
  world.communion = { answers: [], archon, asked: [deeds, echoes, -1] };
}

const bitCount = (bits: number): number =>
  (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);

// How the life lived leans toward each Archon's domain, 0 to 20.
export function alignment(world: World, archon: number): number {
  const c = world.counters;
  if (archon === 0)
    return (
      Math.min(20, c.protects * 2 + c.trades + c.taught * 2 + c.mended * 3) -
      Math.min(10, c.bribes * 2)
    );
  if (archon === 1)
    return Math.min(
      20,
      c.sabotages * 4 + c.ambition * 2 + c.bribes * 2 + bitCount(c.summits) * 5,
    );
  return Math.min(20, c.kindness * 3 + c.mended * 5 + c.relics * 4);
}

export function resonance(
  world: World,
  archon: number,
  asked: readonly number[],
  answers: readonly number[],
): number {
  const affinity = affinityOf(archon);
  const fear = fearOf(archon);
  let score = alignment(world, archon);
  answers.forEach((answer, round) => {
    const entry = world.ledger.find((one) => one.id === asked[round]);
    const nature =
      entry === undefined || round === 2 ? -1 : natureOf(entry.kind);
    if (answer === 3) score += 25;
    else if (nature >= 0 && answer === nature) score += 20;
    else if (nature === 1 && answer === 2 && world.counters.mended > 0)
      score += 10;
    if (answer === affinity) score += 10;
    if (answer === fear) score -= 10;
  });
  return score;
}

// 1 the greater age, 2 the lesser, 0 silence.
export function verdictOf(
  world: World,
  archon: number,
  asked: readonly number[],
  answers: readonly number[],
): number {
  const score = resonance(world, archon, asked, answers);
  const wish = answers[2] ?? -1;
  if (score >= 70 && (wish === affinityOf(archon) || wish === 3)) return 1;
  return score >= 45 && wish !== fearOf(archon) ? 2 : 0;
}

export function commune(world: World, answer: number): string | null {
  const communion = world.communion;
  if (communion === null) return "no Archon is listening";
  if (answer === 3) {
    if (world.wanderer.heirlooms.length === 0)
      return "you carry nothing precious enough to offer";
    world.wanderer.heirlooms.pop();
  }
  const answers = [...communion.answers, answer];
  if (answers.length < 3) {
    world.communion = { ...communion, answers };
    return null;
  }
  const { archon, asked } = communion;
  const verdict = verdictOf(world, archon, asked, answers);
  improve(world, "composure", 4);
  world.communion = null;
  if (verdict === 0) {
    record(world, {
      cause: world.lastDeed,
      kind: "silence",
      what: String(archon),
    });
    return null;
  }
  world.directives[archon] = verdict;
  world.counters.ages |= 1 << (archon * 2 + verdict - 1);
  record(world, {
    cause: world.lastDeed,
    kind: "age",
    size: archon,
    what: directiveName(archon, verdict),
  });
  return null;
}
