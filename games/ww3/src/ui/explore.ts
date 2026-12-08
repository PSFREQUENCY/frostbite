import { courts } from "../world/town-map.ts";
import { flag } from "../rules/road/flags.ts";
import { level } from "../rules/road/settle.ts";
import type { RoadState } from "../rules/road/types.ts";
import { button, el } from "./dom.ts";
import { shopWords, storeWords } from "./feed-words.ts";
import { createMinimap, type Minimap } from "./minimap.ts";
import { offer } from "./shop.ts";
import { goalWords, ranks, townWords } from "./town-words.ts";

// What sits over the picture while the player walks their hometown: the week and their rank in the corner with what to do next, a
// banner when they arrive, what a neighbour says, the button for the door or person in front of them, and a store's counter when they
// order. It is built once and its words changed in place, so nothing flickers as they walk.

export interface Overlay {
  readonly root: HTMLElement;
  readonly map: Minimap;
  quest(head: string, rank: string, line: string, days: string): void;
  // The places worth going, numbered (1 to 9 or a tap heads there), the one being headed for marked.
  goals(items: readonly GoalItem[]): void;
  // With nothing in reach: which way the next place to go is; tapping it walks the player there.
  hint(text: string): void;
  // The door or person in front of the player: what using it does, and whether it can be used now (null for nothing in reach).
  prompt(label: string | null, usable: boolean): void;
  say(line: string, seconds: number): void;
  banner(big: string, small: string, seconds: number): void;
  counter(card: HTMLElement | null): void;
  open(): boolean;
  tick(dt: number): void;
}

// The player's standing on the Road: a newbie until they level up, a champion once they hold a belt, a legend once they win it all.
export function rankOf(road: RoadState): string {
  if ((road.flags & flag("genesis-champion")) !== 0) return ranks[4];
  if (road.belts !== 0) return ranks[3];
  const reached = level(road.xp);
  return reached >= 5 ? ranks[2] : reached >= 3 ? ranks[1] : ranks[0];
}

export interface GoalItem {
  readonly label: string;
  readonly distance: number;
  readonly next: boolean;
}

export function createOverlay(
  onUse: () => void,
  onGo: () => void,
  onGoal: (n: number) => void,
): Overlay {
  const root = el("section", "explore");
  const chip = el("span", "rank");
  const head = el("span", "week");
  const line = el("p", "goal");
  const quest = el("div", "quest");
  const top = el("p", "quest-top");
  const days = el("p", "days");
  top.append(chip, head);
  const list = el("div", "goals");
  quest.append(top, line, list, days, el("p", "how", townWords.howTo));
  let listed = "";
  const map = createMinimap();
  const next = button("", onGo, "next");
  const speech = el("p", "speech");
  const banner = el("div", "arrival");
  const big = el("p", "big");
  const small = el("p", "small");
  banner.append(big, small);
  const use = button("", onUse, "use");
  const slot = el("div", "counter");
  root.append(quest, map.root, banner, speech, use, next, slot);
  let sayLeft = 0;
  let bannerLeft = 0;
  const set = (node: HTMLElement, text: string): void => {
    if (node.textContent !== text) node.textContent = text;
  };
  use.hidden = true;
  banner.hidden = true;
  speech.hidden = true;
  return {
    banner(bigText, smallText, seconds) {
      set(big, bigText);
      set(small, smallText);
      banner.hidden = false;
      bannerLeft = seconds;
    },
    counter(card) {
      slot.replaceChildren(...(card === null ? [] : [card]));
      root.classList.toggle("ordering", card !== null);
    },
    hint(text) {
      set(next, text);
      next.hidden = text === "" || !use.hidden;
    },
    map,
    open: () => slot.childElementCount > 0,
    prompt(label, usable) {
      use.hidden = label === null;
      set(use, label ?? "");
      use.disabled = !usable;
    },
    goals(items) {
      const key = items
        .map(
          (item) => `${item.label}${String(item.distance)}${String(item.next)}`,
        )
        .join("|");
      if (key === listed) return;
      listed = key;
      list.replaceChildren(
        ...items.map((item, at) => {
          const made = button(
            `${String(at + 1)} · ${item.label} · ${String(item.distance)} ${goalWords.away}`,
            () => onGoal(at + 1),
            item.next ? "goal-item next-goal" : "goal-item",
          );
          return made;
        }),
      );
    },
    quest(headText, rank, goal, dayText) {
      set(chip, rank);
      set(head, headText);
      set(line, goal);
      set(days, dayText);
    },
    root,
    say(text, seconds) {
      set(speech, text);
      speech.hidden = text === "";
      sayLeft = seconds;
    },
    tick(dt) {
      bannerLeft -= dt;
      if (bannerLeft <= 0) banner.hidden = true;
      sayLeft -= dt;
      if (sayLeft <= 0) speech.hidden = true;
    },
  };
}

// A store's counter: what it sells today and the $DUN to pay for it, and Done to step back from the counter.
export function counterCard(
  road: RoadState,
  store: number,
  choose: (choice: number) => void,
  done: () => void,
): HTMLElement {
  const [name = "", shelves = ""] = storeWords[store] ?? [];
  const made = el("div", "card low counter-card");
  const actions = el("div", "actions");
  actions.append(
    offer(road, store, choose),
    button(townWords.done, done, "primary"),
  );
  made.append(
    el("h3", "", name),
    el("p", "", shelves),
    el("p", "", `${shopWords.dun} ${road.dun.toLocaleString("en-US")}`),
    actions,
  );
  return made;
}

// The Underground's metro: a train to any district (off in the middle of its court), or Done to stay on the platform.
export function metroCard(
  ride: (court: number) => void,
  done: () => void,
): HTMLElement {
  const made = el("div", "card low counter-card");
  const actions = el("div", "actions");
  actions.append(
    ...courts.map((court, at) => button(court.name, () => ride(at))),
    button(townWords.done, done, "primary"),
  );
  made.append(
    el("h3", "", townWords.metro),
    el("p", "", townWords.ride),
    actions,
  );
  return made;
}
