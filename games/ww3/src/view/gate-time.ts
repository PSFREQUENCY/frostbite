// The Fate Gate's way in, in seconds from when the gate comes on screen, shared by the page's title card and the picture: the magical
// spark's flight down the crystal tunnel to the doors; the title, and its line flashing in under it; the twenty-one symbols round the
// gate coming to life one after another; the spark coming down over the small figure and opening out into the hologram of the symbol
// the player is on; then the panel to move along the symbols and ask fate with. A visit after the first starts ready.

export const gateTimes = {
  // The spark reaches the doors, and the title lands.
  title: 9,
  // The title's line flashes in.
  cookin: 10.2,
  // The symbols come to life, from the foot of the left pillar, over the arch and down the right.
  wake: 11,
  woken: 14,
  // The spark comes down from the doors, and has opened into the hologram.
  drop: 14.4,
  ready: 16.4,
} as const;

export type GateStage =
  "flight" | "title" | "cookin" | "wake" | "turn" | "ready";

export function gateStage(t: number): GateStage {
  if (t < gateTimes.title) return "flight";
  if (t < gateTimes.cookin) return "title";
  if (t < gateTimes.wake) return "cookin";
  if (t < gateTimes.drop) return "wake";
  return t < gateTimes.ready ? "turn" : "ready";
}

// How far the symbols have come to life at `t` (0 to 1).
export const wakeAt = (t: number): number =>
  Math.max(
    0,
    Math.min(1, (t - gateTimes.wake) / (gateTimes.woken - gateTimes.wake)),
  );
