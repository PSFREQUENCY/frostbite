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
import { nudgeFor } from "./nudges.ts";
import { createSpeech, likesCalm } from "./speech.ts";

// The controls, on the picture itself: big buttons for what can be done right here (talk, climb, get in), a quiet row of every way of
// moving under them, each drawn as its key and pressed as well as read; and over them the hero's own box, their face, their name and
// their words coming out in their own voice, who says what to do next as each step comes up (`nudges.ts`), as they wake, and as they find
// themselves on a wall, a roof or in the sea; and says it again after nine seconds of nothing, with the keys that do it. On a touch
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
// How long a line stays once it is all out (seconds: some, and more for every letter), and how long till a step not taken is said again.
const stays = (line: string): number => 2.2 + line.length * 0.035;
const again = 70;
const faceSize = 128;

export function createDeck(
  stage: HTMLElement,
  hands: Hands,
  // Draws the hero's face, saying whether it could; and speaks a line in somebody's voice.
  face: (hero: number, pen: CanvasRenderingContext2D) => boolean = () => false,
  speak: (speaker: string, said: string) => void = () => undefined,
): Deck {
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
  const portrait = page.createElement("canvas");
  portrait.className = "coach-face";
  portrait.width = faceSize;
  portrait.height = faceSize;
  portrait.hidden = true;
  // (A picture of who is named beside it: nothing to read out.)
  portrait.setAttribute("aria-hidden", "true");
  const words = make("div", "coach-words");
  words.append(who, said, keys);
  coach.append(portrait, words);
  const speech = createSpeech(said);
  const calm = likesCalm();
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
  let [place, since] = ["", 0];
  // The step last spoken of and what is being said now; how long ago it was begun, how long it has been all out (-1 with nothing said), whether
  // it is help for somebody lost, and whose face is in the box.
  let [told, saying] = ["", ""];
  let [spoken, stood, drawnFace] = [0, -1, -1];
  let helping = false;
  const say = (day: DayState, line: string, touch: boolean): void => {
    speech.begin(line, hand, touch, calm);
    [spoken, stood] = [0, 0];
    who.textContent = speakerOf(day);
    if (drawnFace !== day.hero) {
      const pen = portrait.getContext("2d");
      const drew = pen !== null && face(day.hero, pen);
      portrait.hidden = !drew;
      drawnFace = drew ? day.hero : -1;
    }
    speak(speakerOf(day), said.textContent ?? "");
  };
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
      const next = nudgeFor(day);
      spoken += dt;
      // One voice, and one thing at a time: waking, where they have got to, and then the next step as it comes up.
      const arrived =
        now !== "foot" && since < linger && !lost ? noteFor(day) : null;
      const note = waking ?? arrived;
      if (note !== null) {
        if (saying !== note) say(day, (saying = note), touch);
        helping = false;
      } else if (next.id !== told || (stood < 0 && (lost || spoken > again))) {
        told = next.id;
        saying = next.said;
        helping = lost;
        say(day, saying, touch);
      } else if (saying !== "" && helping && !lost) stood = -1;
      if (stood >= 0 && speech.step(dt)) {
        stood += dt;
        if (note === null && !lost && stood > stays(said.textContent ?? ""))
          stood = -1;
      }
      coach.hidden = stood < 0;
      if (coach.hidden) return;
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
