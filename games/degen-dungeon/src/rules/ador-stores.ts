import { clerkLine, outAlong, type Sector } from "./ador.ts";
import { fizzTicks, visionTicks } from "./constants.ts";
import { cooled } from "./heat.ts";
import type { Spot } from "./spot.ts";
import type { DayState, Draft, Point } from "./types.ts";

// ADOR's stores (`ador.ts` has the hall they stand in), by floor and sector (0 east, then clockwise a sector at a time to 7 north-east):
// their signs, what they sell, and the spot at each counter, with someone behind it. Omi Omy's drinks bar keeps the concert's own talk
// (`concert.ts`), which sells the spirit625 the stage door asks for. Names, goods and prices are a draft for the owner.
export interface AdorStore {
  readonly floor: number;
  readonly goods: readonly string[];
  readonly id: string;
  readonly label: string;
  readonly sector: Sector;
}
const store = (
  floor: number,
  sector: Sector,
  id: string,
  label: string,
  ...goods: readonly string[]
): AdorStore => ({ floor, goods, id, label, sector });
export const adorStores: readonly AdorStore[] = [
  store(0, 0, "glow", "GLOW & CO", "musk", "mist"),
  store(0, 1, "threads", "THREADS", "jacket", "scarf"),
  store(0, 3, "sweets", "SWEET TOOTH", "candy", "floss"),
  store(0, 4, "sneakers", "SNEAKER VAULT", "kicks", "laces"),
  store(0, 5, "tech", "TECH HUB", "print", "headset"),
  store(0, 6, "phones", "PIXEL PHONES", "lens", "charge"),
  store(0, 7, "omi", "OMI OMY", "tonic"),
  store(1, 0, "sparkle", "SPARKLE", "ring", "chain"),
  store(1, 1, "books", "BOOK NOOK", "guide", "comic"),
  store(1, 2, "food", "FOOD HALL", "noodles", "dumplings"),
  store(1, 3, "home", "COZY HOME", "lamp", "candle"),
  store(1, 4, "sport", "SPORT LAB", "drink", "band"),
  store(1, 5, "toys", "TOY BOX", "plush", "kite"),
  store(1, 6, "games", "GAME ZONE", "demo", "game"),
  store(1, 7, "music", "MUSIC BOX", "headphones", "record"),
];
// A store's spot and talk: `ador-` and its id, but Omi Omy keeps the concert's own.
export const counterOf = (each: AdorStore): string =>
  each.id === "omi" ? "omi-omy" : `ador-${each.id}`;
// Pearl tries the testers at GLOW & CO's display on the first morning, so its counter opens once her wallet is back.
export const pearlAt: Point = outAlong(0, 1_100, 300);
const waitsForPearl = (day: Pick<DayState, "day" | "done">): boolean =>
  day.day !== 1 || day.done.includes("wallet-returned");
export const adorSites: readonly Spot[] = adorStores.map((each) => ({
  ...outAlong(each.sector, clerkLine),
  ...(each.floor > 0 ? { floor: each.floor } : {}),
  id: counterOf(each),
  kind: "talk" as const,
  label: each.id === "omi" ? "Omi Omy" : each.label,
  node: counterOf(each),
  ...(each.id === "glow" ? { when: waitsForPearl } : {}),
}));

// What each good does: its price, the FOMO it calms, standing, frost vision (ticks), heat cooled, a fizz (quicker on foot for a while)
// and a full stomach. Each can be bought once a day.
interface Good {
  readonly calm?: number;
  readonly cool?: number;
  readonly cost: number;
  readonly fed?: true;
  readonly fizz?: true;
  readonly rep?: number;
  readonly vision?: number;
}
export const goods: Readonly<Record<string, Good>> = {
  band: { cost: 8, rep: 1 },
  candle: { calm: 6, cost: 9 },
  candy: { cost: 4, fed: true },
  chain: { cost: 60, rep: 5 },
  charge: { calm: 6, cost: 12 },
  comic: { calm: 6, cost: 6 },
  demo: { calm: 10, cost: 5 },
  drink: { cost: 5, fizz: true },
  dumplings: { cost: 9, fed: true },
  floss: { calm: 6, cost: 6, fed: true },
  // The visitors' stall aboard a saucer (`saucer-deck.ts`).
  gum: { cost: 7, fed: true, fizz: true },
  moonrock: { cost: 30, rep: 3, vision: 60 },
  starmap: { calm: 18, cost: 20, vision: 120 },
  game: { calm: 14, cost: 40 },
  guide: { cost: 15, vision: 60 },
  headphones: { calm: 20, cost: 50 },
  headset: { calm: 15, cost: 45 },
  jacket: { cool: 60, cost: 60, rep: 6 },
  kicks: { cost: 90, fizz: true, rep: 4 },
  kite: { calm: 4, cost: 10, rep: 1 },
  lamp: { calm: 15, cost: 70 },
  laces: { cost: 10, rep: 1 },
  lens: { cost: 40, vision: 90 },
  mist: { calm: 12, cost: 25 },
  musk: { calm: 4, cost: 15, rep: 3 },
  noodles: { calm: 4, cost: 12, fed: true },
  plush: { calm: 8, cost: 12 },
  print: { cost: 35, rep: 4 },
  record: { calm: 8, cost: 18, rep: 1 },
  ring: { cost: 150, rep: 12 },
  scarf: { calm: 8, cost: 20 },
  tonic: { cost: 8, fizz: true },
};

// The talks, for `talk.ts`: each good, then walking away (Omi Omy's are `concert.ts`'s).
type Answer = { readonly does?: string; readonly to?: string };
export const mallNodes: Readonly<Record<string, readonly Answer[]>> =
  Object.fromEntries(
    adorStores
      .filter((each) => each.id !== "omi")
      .map((each) => [
        counterOf(each),
        [
          ...each.goods.map((good) => ({
            does: `mall-${good}`,
            to: counterOf(each),
          })),
          {},
        ],
      ]),
  );

export function mallDeed(day: Draft, name: string): string | null {
  const id = name.slice(5);
  const good = goods[id];
  if (good === undefined) return "nothing to do";
  const flag = `mall-${id}`;
  if (day.done.includes(flag)) return "you bought one today";
  if (day.pocket < good.cost) return "not enough DUN";
  day.pocket -= good.cost;
  day.fomo = Math.max(0, day.fomo - (good.calm ?? 0));
  day.rep += good.rep ?? 0;
  day.vision = Math.min(2 * visionTicks, day.vision + (good.vision ?? 0));
  cooled(day, good.cool ?? 0);
  if (good.fizz === true) day.fizz = fizzTicks;
  if (good.fed === true) day.ateAt = day.tick;
  day.done = [...day.done, flag];
  return null;
}
