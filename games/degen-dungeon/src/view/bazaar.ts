import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  SphereGeometry,
} from "three";

import { bazaar, caveSites } from "../rules/caves.ts";
import { box, hash } from "./hash.ts";
import { caveFloor } from "./hill.ts";
import { coats, skins, type Plan } from "./insider-plans.ts";
import { many, type Placed } from "./kit/kit.ts";

// The Underground Bazaar, full: rows of stalls under striped canopies along the aisles, their tables heaped with pots, rolls of cloth,
// fruit and glittering stones, rugs laid out in front, strings of lanterns looped across the hall, a keeper behind every stall, and
// shoppers walking the aisles (`insiders.ts` draws the people from `bazaarPlans`). The main walk from the back door to the stairs stays
// clear, and so do the three honest traders' own stalls (`rules/caves.ts`).
export interface Bazaar {
  readonly root: Group;
  show(seconds: number): void;
}

export const stallRows = [28, 44, 76, 92] as const;
export const stallCols = [1365, 1373, 1381, 1389, 1397, 1405] as const;
const deep = caveFloor(bazaar.x0 / 100 + 1);
const traders = caveSites
  .filter(({ id }) => id.startsWith("trader-"))
  .map(({ x, z }) => [x / 100, z / 100] as const);
// The stalls that stand: every place in the grid but a few left open, and none on a trader's own patch.
export const stalls: readonly (readonly [number, number])[] = stallRows
  .flatMap((z) => stallCols.map((x) => [x, z] as const))
  .filter(
    ([x, z]) =>
      hash(x, z, 1) >= 0.15 &&
      traders.every(([tx, tz]) => Math.hypot(tx - x, tz - z) > 6),
  );
const cloth = [
  "#d64545",
  "#ffd166",
  "#3fae6b",
  "#6aa8ff",
  "#ff8fd8",
  "#ff8a3c",
];

export const bazaarPlans: readonly Plan[] = (() => {
  const plans: Plan[] = [];
  const base = {
    bag: false,
    face: 0,
    pace: 0,
    place: -1,
    r: 0,
    rise: 0,
    to: [0, 0] as const,
    y: deep,
  };
  const dress = (index: number) => ({
    coat: coats[Math.floor(hash(index, 31, 1) * coats.length)] ?? "#ffd166",
    phase: hash(index, 31, 3) * 10,
    skin: skins[Math.floor(hash(index, 31, 2) * skins.length)] ?? "#c68642",
  });
  stalls.forEach(([x, z], index) =>
    plans.push({ ...base, ...dress(index), doing: "stand", x, z: z - 1.5 }),
  );
  for (let k = 0; k < 52; k += 1) {
    const along = k % 2 === 0;
    const lane = along
      ? (stallRows[k % stallRows.length] ?? 28) + 3.4
      : (stallCols[k % stallCols.length] ?? 1365) + 4;
    plans.push({
      ...base,
      ...dress(100 + k),
      bag: k % 3 === 0,
      doing: "line",
      pace: 0.8 + hash(k, 5, 5) * 0.6,
      to: along ? [1411, lane] : [lane, 97],
      x: along ? 1362 : lane,
      z: along ? lane : 23,
    });
  }
  // A crowd along the main walk, both ways.
  for (let k = 0; k < 18; k += 1)
    plans.push({
      ...base,
      ...dress(200 + k),
      doing: "line",
      pace: 0.9 + (k % 3) * 0.2,
      to: [1408, 55 + (k % 9) * 1.2],
      x: 1364,
      z: 55 + (k % 9) * 1.2,
    });
  return plans;
})();

export function buildBazaar(): Bazaar {
  const root = new Group();
  root.name = "bazaar";
  // Each stall is modelled (`kit/`), its cloth in its own colour, with a rug laid out before every other one.
  const market = many(
    "stall",
    stalls.map(([x, z], index): Placed => [
      new Matrix4().makeTranslation(x, deep, z),
      cloth[index % cloth.length] ?? "#d64545",
    ]),
    false,
    60,
  );
  market.name = "bazaar-stalls";
  const rugs = many(
    "rug",
    stalls
      .filter((_, index) => index % 2 === 0)
      .map(([x, z], index): Placed => [
        new Matrix4()
          .makeScale(0.8, 1, 0.8)
          .setPosition(x, deep + 0.01, z + 2.8),
        cloth[(index + 2) % cloth.length] ?? "#ffd166",
      ]),
    false,
    40,
  );
  // Strings of lanterns looped across the hall, sagging between the walls.
  const [x0, x1, z0, z1] = [
    bazaar.x0 / 100,
    bazaar.x1 / 100,
    bazaar.z0 / 100,
    bazaar.z1 / 100,
  ];
  const strings = 8;
  const perString = 18;
  const lanterns = new InstancedMesh(
    new SphereGeometry(0.16, 20, 14),
    new MeshBasicMaterial({ color: "#ffffff" }),
    strings * perString,
  );
  lanterns.name = "bazaar-lanterns";
  for (let line = 0; line < strings; line += 1)
    for (let k = 0; k < perString; k += 1) {
      const part = k / (perString - 1);
      const index = line * perString + k;
      lanterns.setMatrixAt(
        index,
        box(
          x0 + 2 + ((x1 - x0 - 4) * (line + 0.5)) / strings,
          deep + 5.4 - Math.sin(part * Math.PI) * 1.2,
          z0 + 1 + (z1 - z0 - 2) * part,
          1,
          1,
          1,
        ),
      );
      lanterns.setColorAt(
        index,
        new Color(
          ["#ffb000", "#ff6fb5", "#5beac6"][(k + line) % 3] ?? "#ffb000",
        ),
      );
    }
  root.add(market, rugs, lanterns);
  return {
    root,
    show(seconds) {
      // The lanterns glow brighter and dimmer, like flames.
      lanterns.material.color.setScalar(0.82 + Math.sin(seconds * 3.1) * 0.18);
    },
  };
}
