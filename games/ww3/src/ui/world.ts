import { homeNames, roster } from "../roster/index.ts";
import { foldable } from "./fold.ts";
import {
  dances,
  gearTiers,
  homeTiers,
  streetWords,
  symbols,
} from "./feed-words.ts";

// The world going on without you: a live feed in the corner of the picture of what the other wrestlers of WW3 are up to, a new line
// every few seconds (a chain bought, a fence that zapped someone, a pin in another town, a dance mastered, a fight outside the café).
// It is the game's own world, made up as it goes from the roster; nobody else is connected, and nothing here changes a run. Its title
// folds it away.

export interface WorldFeed {
  // Moves the feed on; it shows only where `visible` says (not over a live match).
  update(now: number, visible: boolean): void;
}

type Line = (
  a: string,
  b: string,
  town: string,
  pick: <T>(list: readonly T[]) => T | undefined,
) => string;

const lines: readonly Line[] = [
  (a, _b, _t, pick) =>
    `${a} just copped ${pick(gearTiers) ?? ""} at the Drip Shop`,
  (a, b, town) => `${a} pinned ${b} in ${town}`,
  (a, _b, _t, pick) =>
    `${a} moved into a ${(pick(homeTiers.slice(1)) ?? "").toLowerCase()}`,
  (a, _b, _t, pick) => `${a} mastered ${pick(dances) ?? ""}`,
  (a) => `whale alert: ${a} bet 10x on themselves`,
  (a, b) => `${a} and ${b} are brawling outside the GM Café`,
  (a, b) => `live on Testnet: ${a} vs ${b}`,
  (a) => `${a} rented TAPE-369. Again`,
  (a, _b, town) => `${a} got zapped by a shorted fence in ${town}`,
  (a, b) => `${a} landed the Moon Shot on ${b}`,
  (a, b) => `${a} laid ${b} to rest with a coffin`,
  (a) => `${a} topped the Mempool Arcade's high scores`,
  (a, b, town) => `${a} cut a promo on ${b} in ${town}`,
  (a, _b, _t, pick) =>
    `the Fate Gate's ${pick(symbols)?.[1] ?? ""} symbol picked ${a}`,
];

export function createWorldFeed(
  root: HTMLElement,
  random: () => number,
): WorldFeed {
  const page = root.ownerDocument;
  const list = page.createElement("ul");
  const title = foldable(root, streetWords.world);
  title.classList.add("world-title");
  root.append(title, list);
  const pool = roster.filter((w) => w.fighter.tier !== "npc");
  const towns = Object.values(homeNames);
  const pick = <T>(items: readonly T[]): T | undefined =>
    items[Math.floor(random() * items.length)];
  let next = 0;
  return {
    update(now, visible) {
      root.hidden = !visible;
      if (now < next) return;
      next = now + 2.5 + random() * 3;
      const make = pick(lines);
      const a = pick(pool)?.name ?? "";
      const b = pick(pool)?.name ?? "";
      if (make === undefined) return;
      const text = make(a, b, pick(towns) ?? "", pick);
      const item = page.createElement("li");
      item.textContent = text.charAt(0).toUpperCase() + text.slice(1);
      list.prepend(item);
      while (list.children.length > 4) list.lastElementChild?.remove();
    },
  };
}
