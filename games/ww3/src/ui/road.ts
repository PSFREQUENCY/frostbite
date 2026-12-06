import { roster } from "../roster/index.ts";
import { choicesFor } from "../rules/road/bookings.ts";
import { affordable, leverages, level, noBet } from "../rules/road/settle.ts";
import { phase, type RoadState } from "../rules/road/types.ts";
import { button, card, el } from "./dom.ts";
import { methods, words } from "./words.ts";

// The Road's screens between the live parts: the week's story, the Commissioner's inspection, the three gyms, what a drill earned, the
// two bookings on offer, the bet, the Genesis Mania picks and undercard, each match's result, and the end of the Road. Each is a card
// whose buttons are the choices the rules accept on that screen.

export interface RoadCards {
  readonly choose: (choice: number) => void;
}

const nameOf = (index: number): string => roster[index]?.name ?? "";

// How blinged out a wrestler is on this Road: a step for every two levels, and one more for each belt they hold.
export function blingOn(road: RoadState): number {
  let belts = 0;
  for (let bits = road.belts; bits > 0; bits >>= 1) belts += bits & 1;
  return Math.min(5, Math.floor((level(road.xp) - 1) / 2) + belts);
}

function standing(road: RoadState): HTMLElement {
  const row = el("p", "standing");
  row.textContent = `${words.level} ${String(level(road.xp))} · ${words.clout} ${String(road.clout)} · ${words.liquidity} ${String(road.liquidity)} · ${words.bling[blingOn(road)] ?? ""}`;
  return row;
}

export function roadCard(road: RoadState, cards: RoadCards): HTMLElement | null {
  const go = (label: string = words.goOn): HTMLButtonElement => button(label, () => cards.choose(0), "primary");
  const me = nameOf(road.fighter);
  const head = `${words.week(Math.max(1, road.week))} · ${me}`;
  let made: HTMLElement | null = null;
  switch (road.phase) {
    case phase.story:
      made = card(head, [
        road.week <= 1
          ? `The Golden Hash has found ${me}. Five weeks to the Main Event, and ${nameOf(road.partner)} has your back.`
          : "A new week on the Road. The Commissioner is watching, and so is the crowd.",
      ], [go()]);
      break;
    case phase.inspect:
      made = card("The Commissioner's inspection", [road.passed ? "Passed: your gear, your Clout and your level all check out." : "Not yet: more Clout, a higher level and proper ring gear will pass it."], [go()]);
      break;
    case phase.gym:
      made = card(head, [words.blingNext], words.gyms.map(([name, line], index) => {
        const pick = button(name, () => cards.choose(index), "choice");
        pick.title = line;
        return pick;
      }));
      break;
    case phase.drilled:
      made = card("Drill complete", [`${"★".repeat(road.stars)}${"☆".repeat(Math.max(0, 3 - road.stars))}`], [go()]);
      break;
    case phase.book:
      made = card(head, ["Two bookings are on offer this week. Pick one."], choicesFor(road).map((booked, index) =>
        button(words.bookings[booked] ?? "", () => cards.choose(index), "choice"),
      ));
      break;
    case phase.bet: {
      const options: HTMLButtonElement[] = [button(words.bets[0] ?? "", () => cards.choose(noBet), "choice")];
      leverages.forEach((times, index) => {
        for (const prop of [0, 1]) {
          const code = index | (prop << 2);
          if (!affordable(road, code)) continue;
          options.push(button(`${String(times)}x ${words.props[prop] ?? ""}`, () => cards.choose(code), "choice"));
        }
      });
      made = card(words.bookings[road.booking] ?? head, ["Back yourself with your Liquidity, or just wrestle."], options);
      break;
    }
    case phase.picks:
      made = card("Genesis Mania: the undercard", ["Call the two big undercard matches before the Main Event."], words.picks.map((line, index) =>
        button(line, () => cards.choose(index), "choice"),
      ));
      break;
    case phase.undercard: {
      const right = Number(road.undercard[2] === (road.picks & 1)) + Number(road.undercard[3] === ((road.picks >> 1) & 1));
      made = card("Genesis Mania: the undercard", [`Your picks: ${String(right)} of 2 called right.`], [go(words.fight)]);
      break;
    }
    case phase.result: {
      const last = road.last;
      const lines = last === null ? [] : [
        `${last.won ? words.won : words.lost} · ${methods[last.method] ?? ""}`,
        `+${String(last.clout)} ${words.clout} · +${String(last.xp)} XP · ${last.payout >= 0 ? "+" : ""}${String(last.payout)} ${words.liquidity}`,
      ];
      made = card(head, lines, [go()]);
      break;
    }
    case phase.over:
      made = card("The Road is over", [`${words.legacy} ${String(road.score)}`], []);
      break;
    default:
      return null;
  }
  made.append(standing(road));
  return made;
}
