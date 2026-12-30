import type { Pose, Subject, Vec } from "./camera.ts";
import type { Standing } from "./speaker.ts";

// A talk, shot the way a film shoots one: over the hero's shoulder at whoever is speaking, the hero listening, the speaker again closer,
// the two of them together, and round again. With nobody there (a laptop, a freezer), the hero alone, from in front of them. The faces sit
// high in the picture, for the words are under them.
export type TalkShot = "alone" | "close" | "over" | "reply" | "two";
const order: readonly (readonly [TalkShot, number])[] = [
  ["over", 5],
  ["reply", 2.8],
  ["close", 4.5],
  ["two", 4.5],
];
const whole = order.reduce((sum, [, lasts]) => sum + lasts, 0);

export function talkShotAt(
  someone: boolean,
  since: number,
): { readonly index: number; readonly kind: TalkShot; readonly part: number } {
  if (!someone)
    return { index: 0, kind: "alone", part: Math.min(1, since / 8) };
  let left = Math.max(0, since) % whole;
  const round = Math.floor(Math.max(0, since) / whole) * order.length;
  for (const [k, [kind, lasts]] of order.entries()) {
    if (left < lasts) return { index: round + k, kind, part: left / lasts };
    left -= lasts;
  }
  return { index: round, kind: "over", part: 0 };
}

export function talkMoment(
  kind: TalkShot,
  hero: Subject,
  tall: number,
  speaker: Standing | null,
  part: number,
): { readonly face: Vec; readonly pose: Pose } {
  // From the speaker toward the hero, and to the right of that way.
  const [sx, sz] =
    speaker === null
      ? [
          hero.x + Math.cos(hero.heading) * 1.4,
          hero.z + Math.sin(hero.heading) * 1.4,
        ]
      : [speaker.x, speaker.z];
  const gap = Math.max(0.5, Math.hypot(hero.x - sx, hero.z - sz));
  const [dx, dz] = [(hero.x - sx) / gap, (hero.z - sz) / gap];
  const at = (
    [x, y, z]: Vec,
    along: number,
    aside: number,
    up: number,
  ): Vec => [x + dx * along - dz * aside, y + up, z + dz * along + dx * aside];
  const them: Vec = [sx, (speaker?.y ?? hero.y) + (speaker?.high ?? 0), sz];
  const us: Vec = [hero.x, hero.y, hero.z];
  const ease = part * part * (3 - 2 * part);
  const shot = (
    face: Vec,
    from: Vec,
    fov: number,
    drop: number,
  ): { readonly face: Vec; readonly pose: Pose } => ({
    face,
    pose: { fov, from, look: [face[0], face[1] - drop, face[2]] },
  });
  const wide = 0.2 * tall;
  switch (kind) {
    case "over":
      return shot(
        at(them, 0, 0, 1.55),
        at(us, 0.75 + 0.25 * tall, 0.42 + wide, Math.max(1.72, tall * 0.94)),
        36 - 2 * ease,
        0.34,
      );
    case "close":
      return shot(
        at(them, 0, 0, 1.55),
        at(them, 1.5 - 0.25 * ease, 0.6, 1.62),
        32,
        0.2,
      );
    case "reply":
      return shot(
        at(us, 0, 0, tall * 0.86),
        at(us, -(0.9 + 0.55 * tall), 0.45 + wide * 0.6, tall * 0.92),
        34 - 2 * ease,
        0.13 * tall,
      );
    case "two": {
      const mid: Vec = [
        (them[0] + us[0]) / 2,
        (them[1] + us[1]) / 2,
        (them[2] + us[2]) / 2,
      ];
      const far = 1.5 + gap * 0.6 + tall * 0.5;
      return shot(
        at(mid, 0, 0, 1.4),
        at(mid, 0.5 - ease * 0.6, -far, 1.6),
        40,
        0.32,
      );
    }
    case "alone":
      return shot(
        at(us, 0, 0, tall * 0.86),
        at(us, -(1.1 + 0.6 * tall), 0.9 - 0.5 * ease, tall * 0.95),
        34,
        0.16 * tall,
      );
  }
}
