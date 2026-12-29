import type { KitName } from "./kit/kit.ts";
import type { Surface } from "./ground/scan.ts";

// What stands in each kind of shop (`shops.ts` sets it out): modelled things (`kit/`), each at a place in the shop's own frame, across
// from the left wall (u) and out from the back wall (w), facing the door ("f"), the back ("b"), or one of the sides; and what its floor,
// walls and front are made of.
export type Facing = "b" | "f" | "l" | "r";
export type Piece = readonly [
  model: KitName,
  u: number,
  w: number,
  facing?: Facing,
  paint?: string,
  y?: number,
];
const row = (count: number, each: (k: number) => Piece): readonly Piece[] =>
  Array.from({ length: count }, (_, k) => each(k));

const till = (paint: string): Piece => ["counter", 5.6, 1.6, "f", paint];
// A corner store's back wall, stocked, and its wall of lit freezers down the left side.
const stocked: readonly Piece[] = [
  ["backbar", 4.35, 0.02],
  ["backbar", 6.85, 0.02],
];
const freezers = (paint: string): readonly Piece[] =>
  row(5, (k) => ["freezer", 0.46, 3.9 + k * 1.4, "r", paint]);

export const furniture: Readonly<Record<string, readonly Piece[]>> = {
  arcade: [
    till("#2b1c52"),
    ...row(4, (k): Piece => [
      "cabinet",
      1.2 + k * 2.6,
      5.6,
      "f",
      ["#e0339a", "#1fae9a", "#e8a81a", "#3f7fd0"][k] ?? "#e0339a",
    ]),
    ...row(3, (k): Piece => [
      "cabinet",
      0.55,
      7.6 + k * 1.15,
      "r",
      ["#7a4fb0", "#e2543f", "#2fa58a"][k] ?? "#7a4fb0",
    ]),
    ["plant", 10.4, 10.4, "f", "#d9d4c8"],
  ],
  bait: [
    till("#2f5d6b"),
    ["tank", 1.1, 4.2, "r"],
    ["tank", 10.1, 4.2, "l"],
    ["rods", 0.05, 7.6, "r"],
    ["bins", 10.8, 7.8, "l"],
    ["chest", 8.6, 10, "l", "#2f6fb5"],
  ],
  barber: [
    till("#7a2430"),
    ["barberchair", 2.5, 6.4, "b", "#a51f33"],
    ["barberchair", 5.6, 6.4, "b", "#a51f33"],
    ["barberchair", 8.7, 6.4, "b", "#a51f33"],
    ["mirrorwall", 2.6, 3.4, "f"],
    ["mirrorwall", 8.6, 3.4, "f"],
    ["plant", 0.8, 10.4, "f", "#d9d4c8"],
  ],
  bodega: [
    till("#1f6b57"),
    ...stocked,
    ["aisle", 3.3, 6.25, "f", "#d8402f"],
    ["aisle", 7.9, 6.25, "f", "#1f8f7a"],
    ...freezers("#1f5fa8"),
    ["chest", 9.8, 9.4, "l", "#1f5fa8"],
    ["atm", 10.7, 3.4, "l", "#e8a81a"],
  ],
  coffee: [
    till("#5a3a28"),
    ["espresso", 4.3, 1.55, "f", undefined, 1.09],
    ["menuboard", 5.6, 0.02, "f", undefined, 2.6],
    ["cafetable", 2.2, 5, "f", "#c96f3b"],
    ["cafetable", 9, 5, "f", "#2f6f57"],
    ["cafetable", 2.2, 8.4, "f", "#2f6f57"],
    ["cafetable", 9.2, 8.5, "f", "#c96f3b"],
    ["shelf", 10.95, 6.8, "l"],
    ["plant", 0.8, 10.4, "f", "#b5694a"],
    ["plant", 10.5, 10.5, "f", "#b5694a"],
  ],
  gas: [
    till("#a3242a"),
    ...stocked,
    ["aisle", 4.2, 6.25, "f", "#7a3fc0"],
    ...freezers("#7a3fc0"),
    ["rollergrill", 7, 1.62, "f", undefined, 1.09],
    ["atm", 10.65, 9, "l", "#2fe0c4"],
    ["bins", 10.8, 5.6, "l"],
  ],
  gym: [
    till("#22262e"),
    ["rack", 2, 5.4, "f", "#b3202a"],
    ["rack", 5.6, 5.4, "f", "#b3202a"],
    ["dumbbells", 9.4, 3.8, "f"],
    ["treadmill", 9.4, 6.6, "f"],
    ["treadmill", 10.4, 6.6, "f"],
    ["mirrorwall", 0.02, 8.4, "r"],
  ],
  hardware: [
    till("#8a5a1f"),
    ["toolwall", 5.6, 0.02],
    ["bins", 3, 6.4, "f"],
    ["bins", 8, 6.4, "f"],
    ["bins", 0.35, 8.4, "r"],
  ],
  laundry: [
    till("#2f6fb5"),
    ...row(5, (k): Piece => ["washer", 0.45, 4 + k * 1.1, "r"]),
    ["cafetable", 8.8, 7, "f", "#e8a81a"],
    ["shelf", 10.95, 4.4, "l"],
    ["plant", 10.4, 10.4, "f", "#e8e2d6"],
  ],
  // A loft's living room (its bed and what else the landlord can put out are `lofts.ts`'s): a sofa on a rug before a wide screen, a
  // kitchen along the back wall, a desk with the shop's laptop by the window, books, pictures and a plant.
  loft: [
    ["rug", 4.4, 6.4, "r", "#8f2f35"],
    ["sofa", 1.3, 6.4, "r", "#2b5d50"],
    ["coffeetable", 3.6, 6.4, "r", undefined, 0.03],
    ["tv", 11.12, 6.4, "l"],
    ["kitchen", 8.4, 0.32, "f", "#46655b"],
    ["desk", 9.7, 9.7, "b"],
    ["deskchair", 9.7, 8.85, "f", "#c96f3b"],
    ["shelf", 0.2, 9.5, "r"],
    ["floorlamp", 0.8, 4.6],
    ["plant", 0.8, 10.7, "f", "#d9d4c8"],
    ["plant", 7.4, 10.8, "f", "#b5694a"],
    ["picture", 0.02, 6.4, "r", undefined, 2.1],
    ["picture", 2.2, 0.02, "f", undefined, 2],
    ["lantern", 5.6, 6.4, "f", "#ffe2b0", 3],
  ],
  noodles: [
    till("#7a2420"),
    ["noodlebar", 10.3, 6, "b", "#a3242a"],
    ["noodlebar", 3.4, 7, "f", "#a3242a"],
    ["menuboard", 5.6, 0.02, "f", undefined, 2.6],
    ...row(3, (k): Piece => ["lantern", 2.6 + k * 3, 4, "f", "#ff5a3c", 2.9]),
  ],
  pawn: [
    till("#3f2a52"),
    ["showcase", 2.5, 6],
    ["showcase", 8.7, 6],
    ...row(4, (k): Piece => [
      "guitar",
      8.2 + k * 0.7,
      0.02,
      "f",
      ["#a8432a", "#c98a2b", "#2b2b30", "#7a2430"][k] ?? "#a8432a",
      1.5,
    ]),
    ["shelf", 0.2, 8.6, "r"],
    ["shelf", 0.2, 9.9, "r"],
  ],
  pizza: [
    ["pizzaoven", 1.7, 1.1],
    till("#1f7a45"),
    ["menuboard", 6.4, 0.02, "f", undefined, 2.6],
    ["cafetable", 2.4, 7.6, "f", "#c22f2a"],
    ["cafetable", 8.6, 7.6, "f", "#c22f2a"],
    ["cafetable", 8.8, 4.8, "f", "#c22f2a"],
  ],
  // Diamond Hands: tables under white cloths, velvet chairs, a great cut diamond over the room, and a turquoise bar.
  restaurant: [
    ["bar", 5.6, 1.4, "f", "#139c90"],
    ["diningtable", 2.6, 5.6, "f", "#0f6f66"],
    ["diningtable", 8.6, 5.6, "f", "#0f6f66"],
    ["diningtable", 2.6, 9, "f", "#0f6f66"],
    ["diningtable", 8.6, 9, "f", "#0f6f66"],
    ["chandelier", 5.6, 7, "f", undefined, 2.75],
    ["plant", 0.8, 10.7, "f", "#c99a4a"],
    ["plant", 10.4, 10.7, "f", "#c99a4a"],
  ],
};

// The floor's surface and colour, the walls' colour, and the front's.
export const finishes: Readonly<
  Record<string, readonly [Surface, string, string, string]>
> = {
  arcade: ["concrete", "#5a5470", "#3a2f63", "#40306e"],
  bait: ["boards", "#a9a08e", "#c3dbe0", "#2f6f86"],
  barber: ["concrete", "#e9e6e0", "#f3efe8", "#8a2c36"],
  bodega: ["concrete", "#cfd0cd", "#efece3", "#2a7a62"],
  coffee: ["boards", "#c9a27c", "#f0e6d4", "#35614f"],
  gas: ["concrete", "#d6d4ce", "#f1efe8", "#b03a34"],
  gym: ["concrete", "#6c7078", "#8a9099", "#2a2e36"],
  hardware: ["concrete", "#a59a86", "#d6c9ab", "#c86f2a"],
  laundry: ["concrete", "#d9ece6", "#cfe6f3", "#2f6fb5"],
  loft: ["boards", "#e3cdb4", "#f3eee4", "#8a9aa8"],
  noodles: ["boards", "#8a6a56", "#f0dcb8", "#9a322c"],
  pawn: ["boards", "#7a6270", "#8a7a9a", "#a8743a"],
  pizza: ["concrete", "#e6d9bd", "#f8f3e0", "#2f8a52"],
  restaurant: ["boards", "#6a5a50", "#1f3a3c", "#128074"],
};
