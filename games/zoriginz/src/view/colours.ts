import { Color } from "three";

import type { Terrain } from "../rules/chunks.ts";
import { chunkSize, landAt } from "./space.ts";

// The land's colours in the 3D world: each kind of terrain has a summer colour and a tint for each season, blended between the four nearest
// chunk centres so the land shades smoothly from meadow into forest. Snow lies in winter, and on high ground all year.
const base: Readonly<Record<Terrain, string>> = {
  crags: "#6d6a72",
  forest: "#2f5a3c",
  hills: "#6f7d4f",
  marsh: "#3f5f55",
  meadow: "#6e9a4c",
  steppe: "#b59a5f",
};

// A season's tint, multiplied in: spring fresh, summer as it is, autumn gold, winter grey.
const seasonTint = ["#e3f5d0", "#ffffff", "#f2c48a", "#c9ced6"] as const;

const colourOf = new Map<Terrain, Color>(
  Object.entries(base).flatMap(([land, value]) =>
    isTerrain(land) ? [[land, new Color(value)]] : [],
  ),
);

function isTerrain(value: string): value is Terrain {
  return value in base;
}

const scratch = new Color();
const blended = new Color();

// The ground's colour at a point (metres east and south), for a season, at a height.
export function groundColour(
  seed: number,
  wx: number,
  wz: number,
  height: number,
  season: number,
  out: Color,
): Color {
  const fx = wx / chunkSize;
  const fy = wz / chunkSize;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = fx - x0;
  const ty = fy - y0;
  blended.setRGB(0, 0, 0);
  const add = (x: number, y: number, weight: number): void => {
    scratch.copy(colourOf.get(landAt(seed, x, y)) ?? blended);
    blended.r += scratch.r * weight;
    blended.g += scratch.g * weight;
    blended.b += scratch.b * weight;
  };
  add(x0, y0, (1 - tx) * (1 - ty));
  add(x0 + 1, y0, tx * (1 - ty));
  add(x0, y0 + 1, (1 - tx) * ty);
  add(x0 + 1, y0 + 1, tx * ty);
  out.copy(blended).multiply(scratch.set(seasonTint[season] ?? "#ffffff"));
  const grain =
    Math.sin(wx * 0.37 + wz * 0.21) * Math.sin(wx * 0.11 - wz * 0.29) * 0.06;
  out.offsetHSL(0, 0, grain);
  const snowLine = season === 3 ? -4 : 30;
  if (height > snowLine)
    out.lerp(scratch.set("#eef2f7"), Math.min(1, (height - snowLine) / 10));
  return out;
}

// Packed earth for a settlement's square and its paths.
export const earth = new Color("#8a7458");

// The colour of a tree's leaves for its kind and the season.
export function leafColour(
  conifer: boolean,
  season: number,
  out: Color,
  variation: number,
): Color {
  if (conifer)
    return out
      .set(season === 3 ? "#5f7a72" : "#24493a")
      .offsetHSL(0, 0, variation * 0.05);
  const leaves = ["#7fb84f", "#3f7a33", "#d88a2f", "#8a8274"] as const;
  return out
    .set(leaves[season] ?? leaves[1])
    .offsetHSL(variation * 0.03, 0, variation * 0.06);
}
