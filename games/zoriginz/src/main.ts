import { setUpSound } from "@frostbite/game-sdk/audio/setup";
import {
  finishRun,
  freshProgress,
  restore,
  withSound,
  type Progress,
} from "@frostbite/game-sdk/best-progress";
import { cardFor } from "@frostbite/game-sdk/card";
import { createGameClient, GameHostError } from "@frostbite/game-sdk/client";
import { createGuideLayer } from "@frostbite/game-sdk/guide-layer";
import { createPause } from "@frostbite/game-sdk/pause";
import {
  connectToPlatform,
  type PlatformPlay,
  sendRun,
} from "@frostbite/game-sdk/play";
import { createRunLoop } from "@frostbite/game-sdk/run-loop";
import { byInput, isTouchScreen } from "@frostbite/game-sdk/touch";
import { attachTapToStart } from "@frostbite/game-sdk/touch-start";

import { readIntent } from "./agents/intent.ts";
import { localVoice } from "./agents/voice.ts";
import { effects, track, trackFor } from "./audio.ts";
import { soundFor } from "./feedback.ts";
import { guide } from "./guide.ts";
import { attachControls } from "./page/controls.ts";
import {
  freshUi,
  onKey,
  onTap,
  type Command,
  type Ui,
} from "./page/director.ts";
import { element } from "./page/elements.ts";
import { narrate, openingLine, refusalLine } from "./page/narrator.ts";
import { pageParts } from "./page/parts.ts";
import { perform } from "./page/perform.ts";
import { attachThree } from "./page/three.ts";
import { zoriginzRules } from "./rules/index.ts";
import { legacyOf } from "./rules/score.ts";
import { hitAt, stagePoint } from "./screen/hit.ts";
import { pageRenderer } from "./screen/renderer.ts";
import { resultOf } from "./screen/result.ts";
import type { Choice } from "./screen/rings.ts";
import { sceneOf } from "./screen/scene.ts";
import type { View } from "./screen/view.ts";
import { createRunSession, type RunSession } from "./session.ts";
import { createWorldView } from "./view/world.ts";

// The page of ZoriginZ: it draws, it plays, it speaks, and it asks the platform to remember. It saves nothing itself and asks nothing of
// the network. The rules, the session, the screen and the voices are in their own modules; this only joins them to the page and platform.
const client = createGameClient();
const parts = pageParts();
const { buttons, note, overlay, screen, status, tapestry } = parts;
// The world in three dimensions, behind the screen; where the browser cannot draw it well, the screen draws the diorama flat.
const world3d = createWorldView(parts.world);
if (world3d !== null) screen.classList.add("over");
const guideLayer = createGuideLayer(screen);
const renderer = pageRenderer(screen, () => world3d !== null, isTouchScreen);

let play: PlatformPlay | null = null;
let progress: Progress = freshProgress;
let session: RunSession | null = null;
// What the screen shows before a first chronicle: the first village, waiting. It is never played and never recorded.
const waiting = createRunSession({ seed: 20_261_124 });
let view: View = { best: 0, newBest: false, phase: "ready", toast: null };
let ui: Ui = freshUi;
let runId: string | null = null;
let titles = new Map<string, string>();
let pulse = 0;

const pause = createPause();
const saveProgress = (): void =>
  void client.progress.save({ best: progress.best, sound: progress.sound });
const sound = setUpSound({
  container: element("sound", "div"),
  effects,
  pause,
  save: (settings) => {
    progress = withSound(progress, settings);
    saveProgress();
  },
  track,
});
const localSeed = (): number => Math.floor(Math.random() * 0x1_0000_0000);
const world = () => (session ?? waiting).state();

// The scene as the hands see it: with the world drawn in three dimensions, its people where they stand on the screen.
const seen = (state = world()) =>
  world3d === null
    ? sceneOf(state, ui.selected)
    : world3d.screenOf(sceneOf(state, ui.selected), ui.selected);

function show(now = performance.now()): void {
  const state = world();
  const model = seen(state);
  parts.read(
    Math.floor(state.week / 52) + 1,
    legacyOf(state),
    progress.best,
    state.wanderer.coin,
  );
  pulse = Math.max(0, pulse - 0.04);
  renderer.render(
    model,
    {
      chosen: ui.chosen,
      lantern: state.wanderer.lanterns > 0,
      offered: state.wanderer.heirlooms.length > 0,
      pulse,
      ring: ui.ring,
    },
    now / 1000,
  );
  guideLayer.show(cardFor(view.phase, guide, () => resultOf(state, view)));
}

pause.subscribe((paused) => parts.paused(paused));
const togglePause = (): void => void (loop.running() && pause.toggle());

const loop = createRunLoop({
  frame() {
    show();
    return session !== null && !session.state().ended;
  },
  page: document,
  pause,
  ticksPerSecond: 30,
});

async function finish(done: RunSession): Promise<void> {
  parts.setRunning(false);
  sound.music(false);
  const result = finishRun(progress, zoriginzRules.score?.(done.state()) ?? 0);
  progress = result.progress;
  view = {
    ...view,
    best: progress.best,
    newBest: result.newBest,
    phase: "over",
  };
  saveProgress();
  ui = freshUi;
  show();
  buttons.start.textContent = "Begin anew";
  await sendRun(play, runId, done.record());
}

function choose(choice: Choice): boolean {
  const running = session;
  if (running === null || !loop.active()) return false;
  const before = running.state();
  const outcome = perform(running, choice);
  driver?.spoke(performance.now() / 1000);
  if (!outcome.ok) {
    sound.sfx("refuse");
    overlay.narrate(refusalLine(outcome.reason));
    return false;
  }
  driver?.accepted(choice, performance.now() / 1000, running.news());
  const after = running.state();
  sound.sfx(
    choice.kind === "wait"
      ? "wheel"
      : soundFor(running.news(), choice.kind === "travel"),
  );
  sound.sound.playMusic(trackFor(sceneOf(after, null)));
  pulse = 1;
  void narrate(localVoice, overlay, choice, before, after, running.news());
  parts.listEarned(running.earned(), titles);
  show();
  if (!after.ended) return true;
  loop.stop();
  void finish(running);
  return true;
}

function run(command: Command): void {
  if (command.kind === "history") {
    if (tapestry.open()) tapestry.close();
    else tapestry.show(world());
  } else if (command.kind === "speak") parts.intent.focus();
  else if (command.kind === "choice") {
    ui = command.ui;
    choose(command.choice);
  } else {
    ui = command.ui;
    if (command.line !== undefined) overlay.narrate(command.line);
    show();
  }
}

const begin = (): Promise<void> =>
  loop.launch(async () => {
    const started = await play?.runs.start().catch(() => null);
    const ready = started?.status === "started" ? started : null;
    runId = ready?.runId ?? null;
    note.textContent = byInput(
      "Type an intent, or click a soul, the ground or the sky.",
      "Tap a soul, the ground or the sky.",
    );
    session = createRunSession({
      onEarned: (id) => {
        sound.sfx("milestone");
        play?.report(id);
      },
      seed: ready?.seed ?? localSeed(),
    });
    view = { ...view, newBest: false, phase: "running", toast: null };
    ui = freshUi;
    parts.listEarned([], titles);
    parts.setRunning(true);
    overlay.narrate(openingLine(session.state()));
    sound.sfx("start");
    sound.music(true);
  });

attachControls(screen, {
  key(action) {
    if (tapestry.open()) {
      if (action === "close" || action === "history") tapestry.close();
      return;
    }
    if (action === "pause") return togglePause();
    if (action === "start" && !loop.running())
      return void (!buttons.start.disabled && begin());
    if (!loop.active()) return;
    const state = world();
    if (driver?.keeps(action, state, ui) === true) return;
    run(onKey(state, seen(state), ui, action));
  },
  tap(clientX, clientY) {
    if (world3d !== null || !loop.active() || tapestry.open()) return;
    const point = stagePoint(screen.getBoundingClientRect(), clientX, clientY);
    if (point === null) return;
    const state = world();
    const model = sceneOf(state, ui.selected);
    run(onTap(state, model, ui, point, hitAt(model, point.x, point.y)));
  },
});
parts.onIntent((text) => {
  if (!loop.active()) return;
  const read = readIntent(world(), text);
  if (read.kind === "unknown") overlay.narrate(read.reason);
  else choose(read.kind === "act" ? { ...read.act, kind: "act" } : read);
});
for (const span of ["season", "year", "decade"] as const)
  buttons[span].addEventListener("click", () => choose({ kind: "wait", span }));
buttons.history.addEventListener("click", () => run({ kind: "history" }));
buttons.dig.addEventListener("click", () => choose({ kind: "dig" }));
buttons.seal.addEventListener("click", () =>
  run(onKey(world(), seen(), ui, "seal")),
);
buttons.pause.addEventListener("click", togglePause);
buttons.start.addEventListener("click", () => void begin());
attachTapToStart(screen, buttons.start);
window.addEventListener("resize", () => show());

const driver =
  world3d === null
    ? null
    : attachThree(world3d, {
        active: () => loop.active(),
        choose,
        open: () => tapestry.open(),
        paused: () => pause.paused(),
        screen,
        show,
        state: world,
        tapped(point, hit) {
          if (hit === null) ui = { ...ui, ring: null, selected: null };
          else run(onTap(world(), seen(), ui, point, hit));
        },
        ui: () => ui,
      });

async function connect(): Promise<void> {
  try {
    await client.ready();
    progress = restore(await client.progress.load());
    view = { ...view, best: progress.best };
    sound.apply(progress.sound);
    play = await connectToPlatform(client);
    const listed = await client.milestones.list().catch(() => []);
    titles = new Map(listed.map((one) => [one.id, one.title]));
    status.textContent = "Connected.";
  } catch (error) {
    status.textContent =
      error instanceof GameHostError
        ? `The platform said: ${error.code}`
        : "Could not connect to the platform. You can still play.";
  }
  buttons.start.disabled = false;
  show();
}

parts.setRunning(false);
show();
void connect();
