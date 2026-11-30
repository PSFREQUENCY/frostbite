import { pauseCopy } from "@frostbite/game-sdk/pause";

import { element } from "./elements.ts";
import { createTapestry, type Tapestry } from "./tapestry.ts";
import { createVoiceOverlay, type VoiceOverlay } from "./voice.ts";

// The page's parts, found once: the readouts over the stage, the buttons under it, the earned list, the voice overlay and the tapestry;
// with the small jobs that only touch them (the readouts, the list of earned milestones, which buttons a chronicle in progress needs).
export interface Parts {
  readonly buttons: {
    readonly decade: HTMLButtonElement;
    readonly dig: HTMLButtonElement;
    readonly history: HTMLButtonElement;
    readonly pause: HTMLButtonElement;
    readonly seal: HTMLButtonElement;
    readonly season: HTMLButtonElement;
    readonly start: HTMLButtonElement;
    readonly year: HTMLButtonElement;
  };
  readonly intent: HTMLInputElement;
  // Lists the milestones earned so far, each by its title where the platform gave one.
  listEarned(ids: readonly string[], titles: ReadonlyMap<string, string>): void;
  readonly note: HTMLParagraphElement;
  // Calls `heard` with what the player typed on the intent line when they press Enter (Escape leaves the line).
  onIntent(heard: (text: string) => void): void;
  readonly overlay: VoiceOverlay;
  // Says on the pause button and in the note whether the chronicle is paused, keeping the note it covered.
  paused(paused: boolean): void;
  // Shows the year, the legacy, the best and the purse.
  read(year: number, score: number, best: number, purse: number): void;
  readonly screen: HTMLCanvasElement;
  // Enables what a chronicle in progress needs, and hides the start button while one runs.
  setRunning(running: boolean): void;
  readonly status: HTMLParagraphElement;
  readonly tapestry: Tapestry;
  readonly world: HTMLCanvasElement;
}

export function pageParts(): Parts {
  const screen = element("screen", "canvas");
  const buttons = {
    decade: element("decade", "button"),
    dig: element("dig", "button"),
    history: element("history", "button"),
    pause: element("pause", "button"),
    seal: element("seal", "button"),
    season: element("season", "button"),
    start: element("start", "button"),
    year: element("year-turn", "button"),
  };
  const readouts = [
    element("year", "strong"),
    element("score", "strong"),
    element("best", "strong"),
    element("purse", "strong"),
  ];
  const earned = element("earned", "ul");
  const intent = element("intent", "input");
  const note = element("note", "p");
  let held = "";
  return {
    buttons,
    intent,
    listEarned(ids, titles) {
      earned.replaceChildren(
        ...ids.map((id) => {
          const item = document.createElement("li");
          item.dataset.milestone = id;
          item.textContent = titles.get(id) ?? id;
          return item;
        }),
      );
    },
    note,
    onIntent(heard) {
      intent.addEventListener("keydown", (event) => {
        if (event.key === "Escape") intent.blur();
        if (event.key !== "Enter") return;
        event.preventDefault();
        const text = intent.value;
        intent.value = "";
        heard(text);
      });
    },
    overlay: createVoiceOverlay({
      box: element("voice", "div"),
      era: element("era", "aside"),
      eraLines: element("era-lines", "ol"),
      eraTitle: element("era-title", "h2"),
      say: element("say", "p"),
      speaker: element("speaker", "p"),
      thought: element("thought", "p"),
    }),
    paused(paused) {
      buttons.pause.textContent = paused ? pauseCopy.resume : pauseCopy.pause;
      if (paused) {
        held = note.textContent;
        note.textContent = pauseCopy.paused;
      } else note.textContent = held;
    },
    read(...values) {
      readouts.forEach(
        (readout, index) => (readout.textContent = String(values[index] ?? 0)),
      );
    },
    screen,
    setRunning(running) {
      buttons.start.hidden = running;
      for (const button of [
        buttons.pause,
        buttons.season,
        buttons.year,
        buttons.decade,
        buttons.dig,
        buttons.history,
        buttons.seal,
      ])
        button.disabled = !running;
      intent.disabled = !running;
    },
    status: element("status", "p"),
    tapestry: createTapestry(
      {
        close: element("tapestry-close", "button"),
        panel: element("tapestry", "aside"),
        threads: element("threads", "div"),
        totals: element("totals", "ul"),
      },
      () => screen.focus({ preventScroll: true }),
    ),
    world: element("world", "canvas"),
  };
}
