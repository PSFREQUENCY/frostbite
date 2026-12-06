import {
  grabReach,
  groundReach,
  ironCentre,
  noStick,
  strikeReach,
} from "../../src/rules/constants.ts";
import { toward, within } from "../../src/rules/geometry.ts";
import { mode, stip, type MatchState } from "../../src/rules/match/types.ts";

// A simple wrestler for tests: walks at the nearest rival, grapples and strikes by turns, pins whoever is down, fires the finisher when
// it is full, and mashes when pinned or caught. `weak` only ever walks and jabs.

export type Move =
  { readonly stick: number } | { readonly button: number } | null;

export function fightMove(
  match: MatchState,
  turn: number,
  weak: boolean,
): Move {
  const you = match.wrestlers[0];
  if (you === undefined) return null;
  if (you.mode === mode.pinned || you.mode === mode.held)
    return weak ? null : turn % 2 === 0 ? { button: 0 } : null;
  if (you.mode !== mode.idle) return null;
  let best = -1;
  let bestDistance = Number.MAX_SAFE_INTEGER;
  match.wrestlers.forEach((other, at) => {
    if (other.team === you.team || other.mode === mode.out) return;
    const distance = (other.x - you.x) ** 2 + (other.z - you.z) ** 2;
    if (distance < bestDistance) {
      best = at;
      bestDistance = distance;
    }
  });
  const target = match.wrestlers[best];
  if (target === undefined)
    return you.stick === noStick ? null : { stick: noStick };
  const direction = toward(target.x - you.x, target.z - you.z);
  const down = target.mode === mode.down;
  const reach = down
    ? groundReach - 100
    : weak
      ? strikeReach - 100
      : grabReach - 100;
  if (!within(you.x, you.z, target.x, target.z, reach))
    return you.stick === direction ? null : { stick: direction };
  if (you.stick !== noStick) return { stick: noStick };
  if (turn % 4 !== 0) return null;
  if (weak) return { button: 0 };
  const counts =
    match.stip !== stip.iron ||
    within(target.x, target.z, 0, 0, ironCentre - 150);
  if (down) return { button: counts ? 1 : 0 };
  if (you.momentum >= 1_000) return { button: 2 };
  return { button: turn % 8 === 0 ? 1 : 0 };
}
