import { heroes } from "../rules/heroes.ts";
import { milestoneIds } from "../rules/milestones.ts";
import type { DayState } from "../rules/types.ts";
import { badgeWords } from "../script/badges.ts";
import { createBadgeBook } from "./badge-book.ts";
import { createDealer } from "./deal.ts";
import { emblemSvg, markOf } from "./emblems.ts";

// Badges as the player sees them: the tray in the picture's top corner, with how many of the game's badges are collected, and the reveal
// when one is earned. A medallion lands big in the middle of the picture, struck in its metal with its emblem, and spins in 3D, a glint
// sweeping across it and glitter twinkling, while light flares behind it and confetti bursts; the badge's name shows under it. Then it
// shrinks and flies up into the tray, which bumps and counts it. Badges earned together are revealed one after another. The words are
// page elements, so they stay sharp; a browser asked for less motion shows the medallion and the words without the movement
// (`badges.css`). Then the badge's share card is held up (`deal.ts`), every time it is earned: collected, or chased to do again. The tray is
// a button that opens the badge book (`badge-book.ts`), and the badge being chased shows under it. It reads nothing of the day.
export const revealMs = 3_300;
export const flyMs = 2_500;
const bits = 64;
const glints = 14;
const colours = [
  "#ffd166",
  "#38e8ff",
  "#ff5d9e",
  "#56f5a6",
  "#c9b6ff",
  "#ffffff",
] as const;

export interface Badges {
  // The badges already collected (as the platform lists them), counted in the tray.
  collect(ids: Iterable<string>): void;
  // How many times each badge has been earned, over every day.
  count(counts: Readonly<Record<string, number>>): void;
  // A badge earned just now, by its id and title.
  earn(id: string, title: string): void;
  // Whether a card or the book is up, so the run stands still.
  holding(): boolean;
  // Called just after the picture is drawn: keeps it for the card of a badge earned since the last one.
  snap(source: HTMLCanvasElement): void;
  // What the platform lists (badges collected, every badge's title and how it is earned), and how many times each has been earned.
  know(
    listed: {
      readonly collected: ReadonlySet<string>;
      readonly hows: ReadonlyMap<string, string>;
      readonly titles: ReadonlyMap<string, string>;
    },
    counts: Readonly<Record<string, number>>,
  ): void;
}
// How the run stands as a badge is earned: the day (null between days), the hero played and the story day the player is on.
export type Standing = readonly [DayState | null, number, number];

export function createBadges(
  stage: HTMLElement,
  standing: () => Standing,
): Badges {
  const page = stage.ownerDocument;
  const make = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    name: string,
    text = "",
  ): HTMLElementTagNameMap[K] => {
    const made = page.createElement(tag);
    made.className = name;
    made.textContent = text;
    return made;
  };
  const vary = (element: HTMLElement, values: Record<string, string>): void => {
    for (const [name, value] of Object.entries(values))
      element.style.setProperty(`--${name}`, value);
  };
  const tray = make("button", "badges");
  tray.type = "button";
  tray.id = "badges";
  tray.setAttribute("aria-label", "Badges collected: open the badge book");
  const count = make("strong", "badges-count", "0");
  tray.append(
    make("span", "badges-coin"),
    count,
    make("span", "badges-of", `/${String(milestoneIds.length)}`),
  );
  const chased = make("p", "badge-chase");
  chased.hidden = true;
  stage.append(tray, chased);
  const collected = new Set<string>();
  let counts: Readonly<Record<string, number>> = {};
  let titles: ReadonlyMap<string, string> = new Map();
  let hows: ReadonlyMap<string, string> = new Map();
  let chasing: string | null = null;
  const chase = (id: string, title = titles.get(id) ?? id): void => {
    chasing = id;
    chased.textContent = `${badgeWords.chasing}: ${title}`;
    chased.hidden = false;
  };
  const dealer = createDealer(stage);
  // The picture of the moment a badge was earned, taken on the next frame drawn after it.
  const photo = page.createElement("canvas");
  let wanted = false;
  const book = createBadgeBook(stage, (id) => chase(id));
  tray.addEventListener("click", () =>
    book.open(
      milestoneIds.map((id) => ({
        collected: collected.has(id),
        count: counts[id] ?? 0,
        how: hows.get(id) ?? "",
        id,
        title: titles.get(id) ?? id,
      })),
    ),
  );
  // Badges waiting their turn: the id, the title, whether it is new, and how many are collected with it.
  const waiting: (readonly [string, string, boolean, number])[] = [];
  let busy = false;

  // The medallion: a stack of rims for its edge, a struck face front and back, a glint and glitter on the front.
  const medal = (id: string): HTMLElement => {
    const [emblem, metal] = markOf(id);
    const coin = make("div", `medal medal-${metal}`);
    for (let layer = 1; layer <= 8; layer += 1) {
      const rim = make("span", "medal-rim");
      vary(rim, { layer: String(layer) });
      coin.append(rim);
    }
    const front = make("span", "medal-face medal-front");
    const back = make("span", "medal-face medal-back");
    front.append(emblemSvg(page, emblem), make("span", "medal-shine"));
    back.append(emblemSvg(page, emblem));
    for (let glint = 0; glint < glints; glint += 1) {
      const spark = make("b", "medal-glint");
      const angle = Math.random() * Math.PI * 2;
      const out = 12 + Math.random() * 30;
      vary(spark, {
        delay: `${(Math.random() * 1.4).toFixed(2)}s`,
        x: `${(46 + Math.cos(angle) * out).toFixed(1)}%`,
        y: `${(46 + Math.sin(angle) * out).toFixed(1)}%`,
      });
      front.append(spark);
    }
    coin.append(back, front);
    return coin;
  };
  const confetti = (): HTMLElement => {
    const burst = make("div", "reveal-burst");
    for (let bit = 0; bit < bits; bit += 1) {
      const piece = make("i", "confetto");
      const angle = Math.random() * Math.PI * 2;
      const reach = 16 + Math.random() * 30;
      vary(piece, {
        c: colours[bit % colours.length] ?? "#ffd166",
        delay: `${(Math.random() * 0.3).toFixed(2)}s`,
        dx: `${(Math.cos(angle) * reach).toFixed(1)}cqi`,
        dy: `${(Math.sin(angle) * reach * 0.7 - 8).toFixed(1)}cqi`,
        spin: `${String(Math.round(Math.random() * 1_080 - 540))}deg`,
      });
      burst.append(piece);
    }
    return burst;
  };
  const next = (): void => {
    const up = waiting.shift();
    if (up === undefined) return;
    busy = true;
    const [id, title, fresh, number] = up;
    const shown = make("div", "reveal");
    shown.setAttribute("role", "status");
    const centre = make("div", "reveal-centre");
    const coin = medal(id);
    centre.append(
      make("span", "reveal-rays"),
      make("span", "reveal-flash"),
      confetti(),
      coin,
    );
    shown.append(
      centre,
      make("p", "reveal-kicker", kicker(id, fresh)),
      make("p", "reveal-title", title),
      make(
        "p",
        "reveal-count",
        `${String(number)} of ${String(milestoneIds.length)} collected`,
      ),
    );
    stage.append(shown);
    setTimeout(() => {
      // Off to the tray in the corner: the way there from the medallion's middle.
      const from = coin.getBoundingClientRect();
      const to = tray.getBoundingClientRect();
      vary(shown, {
        "fly-x": `${String(Math.round(to.left + to.width / 2 - from.left - from.width / 2))}px`,
        "fly-y": `${String(Math.round(to.top + to.height / 2 - from.top - from.height / 2))}px`,
      });
      shown.classList.add("fly");
    }, flyMs);
    setTimeout(() => {
      shown.remove();
      count.textContent = String(number);
      tray.classList.add("bump");
      setTimeout(() => tray.classList.remove("bump"), 700);
      const [emblem, metal] = markOf(id);
      const [day, who, opened] = standing();
      dealer.deal(
        {
          card: Math.max(0, milestoneIds.indexOf(id)),
          day: day?.day ?? opened,
          emblem,
          hero: heroes[who]?.name ?? "",
          how: hows.get(id) ?? "",
          kicker: kicker(id, fresh),
          metal,
          times: (counts[id] ?? 0) + 1,
          pocket: day?.pocket ?? 0,
          title,
          who,
        },
        photo.width > 0 ? photo : null,
        (again) => {
          if (again) chase(id, title);
          else if (chasing === id) chased.hidden = true;
          busy = false;
          next();
        },
      );
    }, revealMs);
  };
  const kicker = (id: string, fresh: boolean): string => {
    const times = counts[id] ?? 0;
    if (fresh) return badgeWords.fresh;
    return chasing === id
      ? badgeWords.doneAgain(times + 1)
      : badgeWords.earnedAgain(times + 1);
  };
  return {
    count(given) {
      counts = given;
    },
    holding: () => dealer.holding() || book.shown(),
    snap(source) {
      if (!wanted || source.width === 0) return;
      wanted = false;
      photo.width = Math.min(1_200, source.width);
      photo.height = Math.round((photo.width * source.height) / source.width);
      photo
        .getContext("2d")
        ?.drawImage(source, 0, 0, photo.width, photo.height);
    },
    know(listed, given) {
      ({ hows, titles } = listed);
      counts = given;
      for (const id of listed.collected) collected.add(id);
      if (!busy) count.textContent = String(collected.size);
    },
    collect(ids) {
      for (const id of ids) collected.add(id);
      if (!busy) count.textContent = String(collected.size);
    },
    earn(id, title) {
      wanted = true;
      const fresh = !collected.has(id);
      collected.add(id);
      waiting.push([id, title, fresh, collected.size]);
      if (!busy) next();
    },
  };
}
