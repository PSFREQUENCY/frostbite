import {
  tone,
  type Effect,
  type Tone,
} from "@frostbite/game-sdk/audio/effects";

// The island's own funny language: whoever speaks babbles a line in syllables of their own voice, one syllable for about every four
// letters (two to fourteen), each a short glide up or down. A question rises at its end and a shout ends on a jump. The words stay on the
// page; the babble is only the sound of them, so it plays the same muted or not and never says anything. The voices are a draft.
export const voiceKinds = [
  "alien",
  "bubbly",
  "gruff",
  "posh",
  "robot",
  "squeak",
] as const;
export type VoiceKind = (typeof voiceKinds)[number];

interface Voice {
  // The pitch the voice speaks round, in hertz, how far a syllable glides, how long one lasts, and its wave.
  readonly base: number;
  readonly glide: number;
  readonly seconds: number;
  readonly wave: Tone["wave"];
}
const voices: Readonly<Record<VoiceKind, Voice>> = {
  alien: { base: 620, glide: 2.2, seconds: 0.07, wave: "sine" },
  bubbly: { base: 440, glide: 1.5, seconds: 0.075, wave: "triangle" },
  gruff: { base: 120, glide: 1.25, seconds: 0.11, wave: "sawtooth" },
  posh: { base: 260, glide: 1.35, seconds: 0.12, wave: "triangle" },
  robot: { base: 330, glide: 1, seconds: 0.08, wave: "square" },
  squeak: { base: 880, glide: 1.6, seconds: 0.055, wave: "square" },
};

// A small whole-number hash of a word, so the same line always babbles the same way.
const hash = (text: string): number => {
  let value = 2_166_136_261;
  for (const letter of text)
    value = Math.imul(value ^ (letter.codePointAt(0) ?? 0), 16_777_619);
  return value >>> 0;
};

export function babble(text: string, kind: VoiceKind): Effect {
  const voice = voices[kind];
  const trimmed = text.trim();
  const count = Math.max(2, Math.min(14, Math.round(trimmed.length / 4)));
  const asking = trimmed.endsWith("?");
  const shouting = trimmed.endsWith("!");
  let seed = hash(trimmed);
  return Array.from({ length: count }, (_, index) => {
    seed = Math.imul(seed ^ (seed >>> 15), 2_246_822_519) >>> 0;
    const lilt = 0.8 + (seed % 45) / 100;
    const last = index === count - 1;
    const rise = last && asking ? 1.5 : last && shouting ? 1.3 : 1;
    const from = voice.base * lilt * (last ? 1 : 1 + (index % 2) * 0.08);
    const to = from * (seed % 2 === 0 ? voice.glide : 1 / voice.glide) * rise;
    return tone(
      voice.wave,
      from,
      to,
      voice.seconds,
      0.22,
      index * (voice.seconds + 0.03),
    );
  });
}

// Who speaks with which voice: the visitors are aliens, Bit is a robot, and everybody else by their name.
export function voiceOf(speaker: string): VoiceKind {
  const name = speaker.toLowerCase();
  if (/envoy|visitor|alien|star stall|beam-down/u.test(name)) return "alien";
  if (name.includes("bit")) return "robot";
  return voiceKinds[hash(name) % voiceKinds.length] ?? "bubbly";
}
