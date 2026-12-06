import type { EffectName } from "./audio.ts";
import type { Hands } from "./controls.ts";
import { roster, type Wrestler } from "./roster/index.ts";
import { noStick } from "./rules/constants.ts";
import { sizes } from "./rules/exhibition.ts";
import { event, matchKind, type MatchKind } from "./rules/match/types.ts";
import { phase } from "./rules/road/types.ts";
import { createSession, type Cabinet, type Session } from "./session.ts";
import { button, card, el } from "./ui/dom.ts";
import type { Hud } from "./ui/hud.ts";
import { blingOn, roadCard } from "./ui/road.ts";
import { createPicker, type Picker } from "./ui/select.ts";
import { methods, words } from "./ui/words.ts";
import type { Show } from "./view/show.ts";

// The game's screens and what moves between them: the title, the select screen, the exhibition's setup, a Road's cards, the entrance
// before each match, the live match or drill (ticked thirty times a second while not paused), and the card after a run. It owns the
// run's session; the page (`main.ts`) joins it to the platform, the sound and the frame.

export interface AppOptions {
  readonly ui: HTMLElement;
  readonly hud: Hud;
  readonly show: Show | null;
  readonly hands: Hands;
  readonly paused: () => boolean;
  readonly startRun: (cabinet: Cabinet) => Promise<{ readonly seed: number; readonly runId: string | null }>;
  readonly finishRun: (session: Session, runId: string | null) => Promise<void>;
  readonly sfx: (name: EffectName) => void;
  readonly music: (fighter: number | null) => void;
  readonly earned: (id: string) => void;
  readonly bling: (fighter: number) => number;
  readonly legends: () => boolean;
  readonly random: () => number;
}

export interface App {
  key(name: string): void;
  press(button: number): void;
  frame(dt: number, time: number): void;
}

type Screen = "title" | "pick" | "setup" | "run" | "entrance" | "over";

// How blinged out a computer wrestler comes out: Legends are iced, everyone else wears what they have earned so far.
const cpuBling = (fighter: number): number => (roster[fighter]?.fighter.tier === "legend" ? 4 : (fighter * 7) % 4);
const kindsInOrder: readonly MatchKind[] = [matchKind.singles, matchKind.triple, matchKind.tag, matchKind.scramble, matchKind.handicap];

export function createApp(options: AppOptions): App {
  const { ui, hud, show } = options;
  let screen: Screen = "title";
  let picker: Picker | null = null;
  let pickFor: "road" | "player" = "road";
  let browsed = 0;
  let session: Session | null = null;
  let runId: string | null = null;
  let kind: MatchKind = matchKind.singles;
  let stip = 0;
  let fighters: number[] = [0, 1];
  let acc = 0;
  let lastStick = noStick;
  let entranceEnds = 0;
  let entranceFor = -1;
  let matchesSeen = 0;
  let drawn = "";
  let clock = 0;
  const unlocked = (w: Wrestler): boolean => w.fighter.tier !== "legend" || options.legends();
  const draw = (key: string, build: () => HTMLElement | null): void => {
    if (key === drawn) return;
    drawn = key;
    const made = build();
    ui.replaceChildren(...(made === null ? [] : [made]));
  };
  const others = (count: number, avoid: number): number[] => {
    const pool = roster.filter((w) => w.fighter.tier !== "npc" && w.fighter.index !== avoid && unlocked(w));
    const out: number[] = [];
    while (out.length < count && pool.length > 0) {
      const at = Math.floor(options.random() * pool.length);
      const [taken] = pool.splice(at, 1);
      if (taken !== undefined) out.push(taken.fighter.index);
    }
    return out;
  };
  const begin = async (cabinet: Cabinet): Promise<void> => {
    const started = await options.startRun(cabinet);
    runId = started.runId;
    matchesSeen = 0;
    session = createSession({ cabinet, onEarned: options.earned, seed: started.seed });
    options.sfx("start");
  };
  const openPicker = (purpose: "road" | "player"): void => {
    pickFor = purpose;
    screen = "pick";
    picker = createPicker({
      bling: options.bling,
      onBack: () => {
        screen = purpose === "road" ? "title" : "setup";
        picker = null;
      },
      onBrowse: (index) => {
        browsed = index;
      },
      onPick: (index) => {
        options.sfx("pick");
        picker = null;
        if (pickFor === "road") void begin("road").then(() => session?.choose(index));
        else fighters = [index, ...others((sizes[kind]?.[0] ?? 2) - 1, index)];
        screen = pickFor === "road" ? "run" : "setup";
      },
      start: pickFor === "road" ? browsed : fighters[0],
      title: purpose === "road" ? words.road : words.exhibition,
      unlocked,
    });
  };
  const titleCard = (): HTMLElement => {
    const made = card(words.title, [words.subtitle, words.tagline], [
      button(words.road, () => openPicker("road"), "primary"),
      button(words.exhibition, () => {
        fighters = [browsed, ...others(1, browsed)];
        screen = "setup";
      }),
    ], "title");
    made.append(el("p", "small", words.controls));
    return made;
  };
  const setupCard = (): HTMLElement => {
    const count = Math.max(sizes[kind]?.[0] ?? 2, fighters.length);
    const names = fighters.slice(0, count).map((index, at) => `${at === 0 ? "You" : "CPU"}: ${roster[index]?.name ?? ""}`);
    return card(words.exhibition, [`${words.kinds[kind] ?? ""} · ${words.stips[stip] ?? ""}`, ...names], [
      button(words.kinds[kind] ?? "", () => {
        kind = kindsInOrder[(kindsInOrder.indexOf(kind) + 1) % kindsInOrder.length] ?? matchKind.singles;
        const [least] = sizes[kind] ?? [2, 2];
        fighters = [fighters[0] ?? 0, ...others(least - 1, fighters[0] ?? 0)];
      }),
      button(words.stips[stip] ?? "", () => {
        stip = (stip + 1) % 5;
      }),
      button("Change your wrestler", () => openPicker("player")),
      button("New opponents", () => {
        fighters = [fighters[0] ?? 0, ...others(fighters.length - 1, fighters[0] ?? 0)];
      }),
      button(words.fight, () => {
        void begin("exhibition").then(() => {
          session?.setup(kind, stip, fighters);
          screen = "run";
        });
      }, "primary"),
      button(words.back, () => {
        screen = "title";
      }),
    ]);
  };
  const overCard = (): HTMLElement => {
    const done = session;
    const road = done?.road();
    const match = done?.match();
    const lines = road !== null && road !== undefined
      ? [`${words.legacy} ${String(road.score)}`, words.bling[blingOn(road)] ?? ""]
      : [match?.winner === 0 ? words.won : words.lost, methods[match?.method ?? 0] ?? ""];
    lines.push(...(done?.earned() ?? []).map((id) => `★ ${id}`));
    return card("Thank you, Genesis Mania!", lines, [
      button(words.again, () => {
        screen = done?.cabinet === "road" ? "title" : "setup";
        if (done?.cabinet === "road") openPicker("road");
      }, "primary"),
      button(words.home, () => {
        screen = "title";
      }),
    ]);
  };
  const live = (dt: number): void => {
    const running = session;
    if (running === null || options.paused()) return;
    acc = Math.min(acc + dt * 30, 6);
    while (acc >= 1) {
      acc -= 1;
      const stick = options.hands.stick();
      if (stick !== lastStick) {
        running.stick(stick);
        lastStick = stick;
      }
      running.tick();
      const match = running.match();
      if (match !== null && match.events.length > 0) {
        show?.land(match.events, match);
        hud.callout(match.events, match);
        for (const code of match.events) {
          const what = Math.floor(code / 16);
          if (what === event.hit) options.sfx("hit");
          else if (what === event.slam || what === event.diveHit) options.sfx("slam");
          else if (what === event.finisher) options.sfx("finisher");
          else if (what === event.count1 || what === event.count2 || what === event.count3) options.sfx("count");
          else if (what === event.bell) options.sfx("bell");
          else if (what === event.kickout || what === event.taunt) options.sfx("crowd");
        }
      }
      if (!running.live()) break;
    }
  };
  return {
    frame(dt, time) {
      clock = time;
      const running = session;
      if (screen === "run" && running !== null) {
        const road = running.road();
        const match = running.match();
        if (match !== null && running.live() && entranceFor !== matchesSeen) {
          entranceFor = matchesSeen;
          entranceEnds = time + 4.6;
          screen = "entrance";
          const me = match.wrestlers[0]?.fighter ?? 0;
          show?.set({ bling: road !== null ? blingOn(road) : options.bling(me), fighter: me, kind: "entrance", started: time });
          options.music(me);
        } else if (running.live()) {
          live(dt);
          const now = running.match();
          if (now !== null) {
            hud.match(now);
            show?.set({
              blings: now.wrestlers.map((w, index) =>
                index === 0 ? (road !== null ? blingOn(road) : options.bling(w.fighter)) : cpuBling(w.fighter),
              ),
              kind: "match",
              match: now,
            });
            if (now.over) matchesSeen += 1;
          } else if (road?.drill !== null && road?.drill !== undefined) hud.drill(road.drill, road.drill.gym);
          draw("live", () => null);
        } else {
          hud.clear();
          if (running.ended()) {
            screen = "over";
            void options.finishRun(running, runId);
            options.music(null);
          } else if (road !== null) {
            if (road.phase === phase.select) draw("road-select", () => null);
            else draw(`road-${String(road.phase)}-${String(road.week)}-${String(road.tick)}`, () => roadCard(road, { choose: (choice) => void running.choose(choice) }));
            show?.set({ bling: blingOn(road), fighter: road.fighter, kind: "select" });
          } else if (running.match()?.over === true) {
            running.finish();
            screen = "over";
            void options.finishRun(running, runId);
          }
        }
      } else if (screen === "entrance") {
        if (time >= entranceEnds) screen = "run";
        draw("entrance", () => el("p", "banner", roster[session?.match()?.wrestlers[0]?.fighter ?? 0]?.name ?? ""));
      } else if (screen === "pick" && picker !== null) {
        const shown = picker;
        draw(`pick-${pickFor}`, () => shown.root);
        show?.set({ bling: options.bling(browsed), fighter: browsed, kind: "select" });
      } else if (screen === "setup") {
        draw(`setup-${String(kind)}-${String(stip)}-${fighters.join(",")}`, setupCard);
        show?.set({ bling: options.bling(fighters[0] ?? 0), fighter: fighters[0] ?? 0, kind: "select" });
      } else if (screen === "over") draw("over", overCard);
      else {
        draw("title", titleCard);
        show?.set({ bling: 3, fighter: browsed, kind: "select" });
      }
      show?.frame(dt, time, acc);
    },
    key(name) {
      if (screen === "pick") picker?.key(name);
      else if (name === "enter" && screen === "title") openPicker("road");
      else if (name === "enter" && screen === "entrance") entranceEnds = clock;
    },
    press(button) {
      if (screen === "entrance") {
        entranceEnds = clock;
        return;
      }
      if (session === null || !session.live() || options.paused()) return;
      session.press(button);
    },
  };
}
