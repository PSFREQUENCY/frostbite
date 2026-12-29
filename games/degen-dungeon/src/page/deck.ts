import { isTouchScreen } from "@frostbite/game-sdk/touch";

import { createIdle, patience } from "../idle.ts";
import { clinging, onTheRoof } from "../rules/climb.ts";
import { swimming } from "../rules/swim.ts";
import { flies, type DayState } from "../rules/types.ts";
import type { Hands } from "./controls.ts";
import { noteFor } from "./hud.ts";
import { createMinimap } from "./minimap.ts";
import {
  alwaysFor,
  handOf,
  hotFor,
  keyOf,
  speakerOf,
  type Doing,
  type Hand,
  type Prompt,
} from "./prompts.ts";
import { goalFor } from "./words.ts";

// The controls, on the picture itself: big buttons for what can be done right here (talk, climb, get in), a quiet row of every way of
// moving under them, each drawn as its key and pressed as well as read; and over them the hero's own box, who says what to do and which
// button does it as they wake, as they find themselves on a wall, a roof or in the sea, and after nine seconds of nothing. On a touch
// screen the round buttons are the controls (`touch.css`), and only the box shows.
export interface Deck {
  render(
    day: DayState | null,
    dt: number,
    lifts: { readonly down: boolean; readonly up: boolean },
    waking: string | null,
  ): void;
}
const linger = 7;

export function createDeck(stage: HTMLElement, hands: Hands): Deck {
  const page = stage.ownerDocument;
  const make = (tag: "div" | "p", name: string): HTMLElement => {
    const made = page.createElement(tag);
    made.className = name;
    return made;
  };
  const deck = make("div", "deck");
  const coach = make("div", "coach");
  const who = make("p", "coach-who");
  const said = make("p", "coach-said");
  const keys = make("div", "coach-keys");
  coach.setAttribute("aria-live", "polite");
  coach.append(who, said, keys);
  const hot = make("div", "deck-hot");
  const always = make("div", "deck-always");
  deck.append(coach, hot, always);
  deck.hidden = true;
  stage.append(deck);
  const map = createMinimap(stage);

  let hand: Hand = "keys";
  page.defaultView?.addEventListener("gamepadconnected", (event) => {
    hand = handOf(event.gamepad.id);
  });
  page.defaultView?.addEventListener("gamepaddisconnected", () => {
    hand = "keys";
  });
  const presses: Readonly<Record<Doing, () => void>> = {
    act: hands.act,
    bag: hands.bag,
    crawl: () => hands.gait(3),
    down: () => hands.lift(-1),
    duck: () => hands.gait(2),
    jump: hands.jump,
    look: hands.look,
    move: () => undefined,
    pause: hands.pause,
    power: hands.power,
    run: () => hands.gait(1),
    shoot: hands.shoot,
    up: () => hands.lift(1),
  };
  const drawn = new Map<HTMLElement, string>();
  const row = (into: HTMLElement, prompts: readonly Prompt[]): void => {
    const now = JSON.stringify([hand, prompts]);
    if (drawn.get(into) === now) return;
    drawn.set(into, now);
    into.replaceChildren(
      ...prompts.map(({ doing, on, words }) => {
        const button = page.createElement("button");
        button.type = "button";
        button.className = "chip";
        button.tabIndex = -1;
        button.dataset.doing = doing;
        if (on === true) button.dataset.on = "yes";
        const key = page.createElement("kbd");
        key.textContent = keyOf(doing, hand);
        const text = page.createElement("span");
        text.textContent = words;
        button.append(key, text);
        button.addEventListener("click", () => {
          presses[doing]();
          // The keys go on being the game's.
          button.blur();
        });
        return button;
      }),
    );
  };

  const idle = createIdle();
  let place = "";
  let since = 0;
  return {
    render(day, dt, lifts, waking) {
      const quiet = idle.step(day, dt);
      map.render(day);
      deck.hidden = day === null || day.talk !== null;
      if (day === null || deck.hidden) return;
      const touch = isTouchScreen();
      const here = hotFor(day, lifts);
      if (!touch) {
        row(hot, here);
        row(always, alwaysFor(day));
      }
      // Somewhere with keys of its own: said for a few seconds on getting there.
      const now = clinging(day)
        ? "wall"
        : onTheRoof(day)
          ? "roof"
          : swimming(day)
            ? "sea"
            : flies(day.ride)
              ? "sky"
              : day.ride;
      since = now === place ? since + dt : 0;
      place = now;
      const lost = quiet >= patience;
      const line =
        waking ??
        (lost
          ? goalFor(day)
          : now !== "foot" && since < linger
            ? noteFor(day)
            : null);
      coach.hidden = line === null;
      if (line === null) return;
      who.textContent = speakerOf(day);
      if (said.textContent !== line) said.textContent = line;
      keys.hidden = !lost || touch;
      if (lost && !touch)
        row(keys, [
          { doing: "move", words: "Follow the arrows" },
          { doing: "run", words: "Run" },
          ...here.slice(0, 2),
        ]);
      else if (lost) {
        keys.hidden = false;
        row(keys, []);
        keys.textContent = "Follow the arrows: slide your left thumb to walk.";
        drawn.delete(keys);
      }
    },
  };
}
