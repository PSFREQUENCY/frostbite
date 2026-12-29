import { venues } from "../rules/venues.ts";

// The Global DEX's steps and podium as ground (`dex.ts` builds them): the hall stands a metre up, and broad steps fill the pavement in
// front of it, down to the kerb and no farther. `podiumAt` is for everyone who walks there; people passing by go round the steps.
export const dexLot = venues.find(({ kind }) => kind === "bank")?.lot ?? {
  x0: 12_800,
  x1: 17_000,
  z0: 19_000,
  z1: 23_200,
};
const front = dexLot.z0 / 100;
const [west, east] = [dexLot.x0 / 100, dexLot.x1 / 100];
export const podium = 1;
export const rise = 0.2;
export const tread = 0.6;
export const stairs = { x0: west + 5, x1: east - 5, z0: front - 3 };

// The ground on the steps and podium (metres above the street), or null off them.
export function podiumAt(x: number, z: number): number | null {
  if (x >= west && x <= east && z >= front && z <= dexLot.z1 / 100)
    return podium;
  if (x < stairs.x0 || x > stairs.x1 || z < stairs.z0 || z >= front)
    return null;
  return Math.min(podium, rise * (Math.floor((z - stairs.z0) / tread) + 1));
}
