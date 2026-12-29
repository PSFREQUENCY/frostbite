import { storeys } from "../rules/climb.ts";
import type { Flat } from "../rules/flats.ts";
import { roofAt } from "./lots.ts";

// How high each storey a climber can cling to is over the street (metres): the wall up to just under its roof, split into its storeys, or
// `storey` metres each where there is no roof over it. A flat's floor is at its window's storey.
export const storey = 2.8;
export const storeyAt = (level: number, top: number | null): number =>
  level * (top === null ? storey : Math.max(1, top - 0.8) / storeys);
export const flatHeight = ({ east, level, south, x, z }: Flat): number =>
  storeyAt(level, roofAt((x + east * 130) / 100, (z + south * 130) / 100));
