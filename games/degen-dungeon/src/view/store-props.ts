// The goods on the corner stores' and the stations' aisles, facing out on both sides: `knocks.ts` draws them, for a hero who brushes past
// can knock them off and a clerk puts them back (the shelves themselves are modelled, `shop-furniture.ts`). Each is its place in the
// shop's own frame (across, out from the back, up), its size and its colour.
export type Good = readonly [
  u: number,
  w: number,
  y: number,
  width: number,
  height: number,
  deep: number,
  colour: string,
];
const colours = [
  "#d8402f",
  "#e8a81a",
  "#1f9f86",
  "#d8659a",
  "#3f7fd0",
  "#e8803a",
];
const tint = (k: number): string =>
  colours[((k % colours.length) + colours.length) % colours.length] ??
  "#ffffff";
export const aisleGoods = (u: number): readonly Good[] =>
  [-1, 1].flatMap((side) =>
    [0.28, 0.68, 1.08].flatMap((foot) =>
      Array.from({ length: 9 }, (_, k): Good => {
        const tall = 0.2 + ((k * 5 + Math.round(foot * 10)) % 3) * 0.05;
        return [
          u + side * 0.38,
          4.3 + k * 0.48,
          foot + tall / 2,
          0.13,
          tall,
          0.34,
          tint(k + side + Math.round(foot * 12)),
        ];
      }),
    ),
  );
// Where each kind of shop's aisles run (across, u).
export const aisles: Readonly<Record<string, readonly number[]>> = {
  bodega: [3.3, 7.9],
  gas: [4.2],
};
