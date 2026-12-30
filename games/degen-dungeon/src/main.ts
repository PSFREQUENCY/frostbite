import type { RunView } from "@frostbite/game-sdk/card";
import { cardFor } from "@frostbite/game-sdk/card";
import { createGameClient } from "@frostbite/game-sdk/client";
import { createGuideLayer } from "@frostbite/game-sdk/guide-layer";
import { createPause } from "@frostbite/game-sdk/pause";
import { type PlatformPlay, sendRun } from "@frostbite/game-sdk/play";
import { createRunLoop } from "@frostbite/game-sdk/run-loop";
import { restartDelayMs } from "@frostbite/game-sdk/touch-start";

import { effects } from "./audio.ts";
import { guideFor, titleGuide } from "./guide.ts";
import { createBag } from "./page/bag.ts";
import { attachControls, type Mode } from "./page/controls.ts";
import { element, everyFrame } from "./page/elements.ts";
import { handsFor, switchButtons, wireButtons } from "./page/hands.ts";
import { createClips } from "./page/clips.ts";
import { createDeck } from "./page/deck.ts";
import { join } from "./page/connect.ts";
import { createCredits } from "./page/credits.ts";
import { createPick } from "./page/pick.ts";
import { createBadges } from "./page/badges.ts";
import { listEarned, notePauses, noteFor, wakingLine } from "./page/hud.ts";
import { createPanel } from "./page/panel.ts";
import { setUpGameSound } from "./page/sound-kit.ts";
import {
  afterDay,
  choosing,
  freshProgress,
  nextRun,
  type Progress,
} from "./progress.ts";
import { ticksPerSecond } from "./rules/constants.ts";
import { heroes } from "./rules/heroes.ts";
import { drawScreen } from "./screen/flat.ts";
import { resultOf } from "./screen/result.ts";
import { createRunSession, type Choice, type RunSession } from "./session.ts";
import { worldOn } from "./view/world-on.ts";

// The page of the game: it draws, plays and asks the platform to remember, and joins the modules to the page and the platform. One Enter or
// tap starts a run: the cinematic (the first time), the hero ring on a game's first day (and every day once the story is won), then the day.
const client = createGameClient();
const status = element("status", "p");
const note = element("note", "p");
const screen = element("screen", "canvas");
const worldCanvas = element("world", "canvas");
const guideLayer = createGuideLayer(screen);
const earnedList = element("earned", "ul");
const panel = createPanel({
  answer: (choice) => hands.answer(choice),
  chime: (gain) => sound.sfx(gain ? "coinIn" : "coinOut"),
  speak: (speaker, said) => sound.speak(speaker, said),
});
const bag = createBag();
const clips = createClips();
const wishText = element("wish-text", "input");
const startButton = element("start", "button");
const pauseButton = element("pause", "button");
const context = screen.getContext("2d");
const world = worldOn(worldCanvas);
const credits = createCredits(world !== null);
const stage = element("stage", "div");
const badges = createBadges(stage, () => [
  session?.state() ?? null,
  hero,
  progress.day,
]);
const pick = createPick(turn);
let play: PlatformPlay | null = null;
let progress: Progress = freshProgress;
let session: RunSession | null = null;
let view: RunView = { best: 0, newBest: false, phase: "ready", toast: null };
let runId: string | null = null;
let titles = new Map<string, string>();
let hero = freshProgress.hero;
// The run's seed until a hero wakes; the clock; until when the camera stays on the hands or the waking face.
let seed = 0;
let seconds = 0;
let closeUntil = 0;
let wakeUntil = 0;
let endedAt = -restartDelayMs;
const pause = createPause();
notePauses(pause, note, pauseButton);
// The progress changed and saved.
const keep = (patch: Partial<Progress>): void =>
  void client.progress.save((progress = { ...progress, ...patch }));
const sound = setUpGameSound({
  container: element("sound", "div"),
  effects,
  pause,
  save: (settings, tune) => keep({ sound: settings, track: tune }),
  track: () => progress.track,
});
const locked = (): boolean => (heroes[hero]?.hidden ?? true) && !progress.slip;
// Whether the ring is up: a game's first day, every day once the story is won, or a saved hero that cannot be played.
const ringUp = (): boolean => choosing(progress) || locked();

function show(dt = 0): void {
  const day = session?.state() ?? null;
  const playing = view.phase === "running" ? day : null;
  // A run started and waiting for its hero: the cinematic, then the ring. Until a hero wakes, a phone shows only the way to play.
  const waking = loop.running() && session === null;
  const woken = seconds < wakeUntil ? wakingLine(playing) : null;
  document.body.dataset.awake = session === null ? "no" : "yes";
  panel.render(playing, progress.best, progress.day);
  bag.render(playing);
  deck.render(
    pause.paused() || clips.playing() || badges.holding() ? null : playing,
    dt,
    panel.lifts(),
    woken,
  );
  if (playing !== null) {
    world?.day(playing, seconds, dt, seconds < closeUntil, clips.current());
    if (!pause.paused()) note.textContent = woken ?? noteFor(playing);
  } else if (waking && credits.on())
    credits.frame(dt, (at) => world?.opening(at) ?? null);
  else if (waking) world?.turntable(hero, locked(), seconds, dt);
  else world?.opening(0.5);
  badges.snap(worldCanvas);
  pick.show(
    waking && !credits.on() && ringUp() ? guideFor(hero, progress) : null,
  );
  if (context !== null)
    drawScreen(context, view.phase === "ready" ? null : day, world !== null);
  guideLayer.show(
    cardFor(view.phase, titleGuide, () =>
      day === null ? null : resultOf(day, view),
    ),
  );
}

const setRunning = (running: boolean): void =>
  switchButtons(running, startButton, moveButtons);

async function finish(finished: RunSession): Promise<void> {
  setRunning(false);
  sound.music(false);
  endedAt = performance.now();
  const done = afterDay(progress, finished.state());
  keep(done.progress);
  badges.count(progress.earned);
  view = { ...view, best: progress.best, newBest: done.newBest, phase: "over" };
  show();
  startButton.textContent = "Another day";
  await sendRun(play, runId, finished.record());
}

const loop = createRunLoop({
  frame(ticks) {
    const dt = ticks / ticksPerSecond;
    seconds += dt;
    const running = session;
    if (running === null) {
      // A game's own hero wakes as soon as the cinematic is done.
      if (!credits.on() && !ringUp()) wake();
      show(dt);
      return true;
    }
    // A badge's card or the book up: the run stands exactly where it was.
    if (badges.holding()) {
      show(dt);
      return true;
    }
    const before = running.state();
    if (clips.playing()) clips.step(dt);
    else
      for (let at = 0; at < ticks && !running.state().ended; at += 1)
        running.tick();
    clips.watch(before, running.state());
    listEarned(earnedList, running.earned(), titles);
    show(dt);
    // The day over, its last scene plays first.
    if (!running.state().ended || clips.playing()) return true;
    void finish(running);
    return false;
  },
  page: document,
  pause,
  ticksPerSecond,
});

// A choice during a day; a spot used is a moment for the close-up.
function choose(choice: Choice): void {
  const running = session;
  // Before the hero wakes, acting is Enter's start (the cinematic skipped, or the hero woken).
  if (running === null) return void (choice.type === "act" && start());
  if (!loop.active() || badges.holding()) return;
  // A clip playing: anything but a step skips it.
  if (clips.playing() && choice.type !== "move") return clips.skip();
  const before = running.state();
  const outcome = running.send(choice);
  clips.watch(before, running.state());
  if (choice.type !== "move") sound.sfx(outcome.ok ? "catch" : "miss");
  if (outcome.ok && choice.type === "act") closeUntil = seconds + 0.9;
  wakeUntil = 0;
  listEarned(earnedList, running.earned(), titles);
  show();
  if (!running.state().ended || clips.playing()) return;
  loop.stop();
  void finish(running);
}

const begin = (): Promise<void> =>
  loop.launch(async () => {
    const started = await play?.runs.start().catch(() => null);
    const ready = started?.status === "started" ? started : null;
    runId = ready?.runId ?? null;
    seed = ready?.seed ?? Math.floor(Math.random() * 0x1_0000_0000);
    session = null;
    clips.reset();
    view = { ...view, newBest: false, phase: "running", toast: null };
    listEarned(earnedList, [], titles);
    setRunning(true);
    sound.sfx("start");
    sound.music(true);
  });

// The chosen hero wakes and the day begins; a locked hero cannot be woken.
function wake(): void {
  if (locked()) return sound.sfx("miss");
  session = createRunSession({
    ...nextRun(progress),
    hero,
    onEarned: (id) => {
      sound.sfx("milestone");
      play?.report(id);
      badges.earn(id, titles.get(id) ?? id);
    },
    seed,
  });
  wakeUntil = seconds + 6;
  keep({ hero, seen: true });
  sound.sfx("start");
}

// Enter and the middle of the screen: start a run; then skip the cinematic, wake the hero on the ring, or act once the day is going.
function start(): void {
  if (!loop.running()) return void (startButton.disabled || begin());
  if (session !== null) return choose({ type: "act" });
  if (credits.on()) credits.stop();
  else wake();
}

// Left and right on the ring (which also ends the cinematic).
function turn(by: number): void {
  if (!loop.running() || session !== null) return;
  if (!credits.on() && ringUp())
    hero = (hero + by + heroes.length) % heroes.length;
  credits.stop();
  show();
}

const mode = (): Mode => {
  if (!loop.running() || session === null) return "waiting";
  return session.state().talk === null ? "playing" : "asked";
};

async function connect(): Promise<void> {
  const joined = await join(client, world !== null);
  ({ play, progress, titles } = joined);
  badges.know(joined, progress.earned);
  hero = progress.hero;
  view = { ...view, best: progress.best };
  sound.apply(progress.sound, progress.track);
  status.textContent = joined.status;
  startButton.disabled = false;
  show();
}

const hands = handsFor({
  answers: (day) => panel.answers(day),
  bag: () => bag.toggle(),
  choose,
  day: () => session?.state() ?? null,
  jump: () => world?.jump(),
  pause: () => void (loop.running() && pause.toggle()),
  running: () => loop.running(),
  start,
  tapStart: () => {
    if (loop.running() || performance.now() - endedAt >= restartDelayMs)
      start();
  },
  turn,
  wish: (text) => world?.write(text),
  wishText: () => wishText.value,
  yaw: () => world?.yaw() ?? -Math.PI / 2,
});
attachControls(screen, hands, mode);
const deck = createDeck(stage, hands, world?.portrait, sound.speak);
const moveButtons = wireButtons(hands);
startButton.addEventListener("click", () => void begin());
setRunning(false);
// Between days nothing ticks, so the ring turns on the browser's own frames.
if (world !== null)
  everyFrame((time, dt) => {
    if (loop.running()) return;
    seconds = time;
    show(dt);
  });
void connect();
