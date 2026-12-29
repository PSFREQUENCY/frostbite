import { moveOf, type MoveName } from "../body/moves.ts";

// How fast a movement goes to be on the beat (after the 3D people kit's crowd): its bars take a whole number of beats.
export const onBeat = (move: MoveName, beatsPerSecond: number): number => {
  const lasts = moveOf(move).seconds;
  const beats = Math.max(1, Math.round(lasts * beatsPerSecond));
  return (lasts * beatsPerSecond) / beats;
};
