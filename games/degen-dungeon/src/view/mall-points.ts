import { middles, type Sector } from "../rules/ador.ts";

// Points in ADOR's hall, in metres from its middle (`rules/ador.ts`): along a sector's middle and across it, and the turn that faces a
// mesh's +z out along that middle.
export const sectorPoint = (
  sector: Sector,
  out: number,
  side: number,
): readonly [number, number] => {
  const [ux, uz] = middles[sector];
  return [(ux * out - uz * side) / 1_024, (uz * out + ux * side) / 1_024];
};
export const sectorTurn = (sector: Sector): number => {
  const [ux, uz] = middles[sector];
  return Math.atan2(ux, uz);
};
