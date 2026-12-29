import { invading } from "../rules/invasion.ts";
import { spotNamed } from "../rules/places.ts";
import { roomAt } from "../rules/rooms.ts";
import type { DayState } from "../rules/types.ts";
import { venueAt } from "../rules/venues.ts";
import { questAt } from "../quest.ts";
import { questOf } from "../rules/story.ts";
import { clipWords, type ClipKind } from "../script/clips.ts";
import {
  isScene,
  sceneLength,
  sceneWords,
  shotAt,
  type SceneName,
} from "../script/scenes.ts";
import { element } from "./elements.ts";
import { mateName, questLine } from "./words.ts";

// The scenes that begin and finish every quest of the story, shot by shot (`script/scenes.ts`), each followed by a look at where the next
// quest is, and the short clips that start or finish any other task: walking into a shop or a landmark for the first time today, finishing a story
// beat or an activity, taking a ride, a letter, a lantern, a moonshot landing or rugging, the shuttle to the moon. While one plays the
// day waits (nothing is missed), the screen is letterboxed with a title, and any key or tap skips it.
export interface Clip {
  readonly kind: ClipKind;
  readonly length: number;
  readonly line: string;
  readonly title: string;
}
const sceneOf = (name: SceneName, title = "", told = ""): Clip => ({
  kind: name,
  length: sceneLength(name),
  line: told,
  title: title === "" ? sceneWords[name].title : title,
});
// The line under a clip at a moment: a scene has one a shot, and tells the quest's own words under a shot with none.
const lineOf = ({ kind, line }: Clip, part: number): string => {
  if (!isScene(kind)) return line;
  const said = sceneWords[kind].shots[shotAt(kind, part).index]?.[1] ?? "";
  return said === "" ? line : said;
};

const clip = (key: string, title?: string): Clip | null => {
  const words = clipWords[key];
  if (words === undefined) return null;
  const [kind, named, line] = words;
  return {
    kind,
    length: kind === "sky" ? 4 : kind === "show" ? 30 : 2.6,
    line,
    title: title ?? named,
  };
};
// The words for a newly finished thing, by its id.
const finished = (id: string): Clip | null => {
  const kind = id.split("-")[0] ?? "";
  if (["bike", "car", "moto", "scooter", "semi", "truck", "van"].includes(kind))
    return clip(kind);
  if (["fit", "game", "letter"].includes(kind)) return clip(kind);
  if (kind === "statue")
    return clip("statue", spotNamed(id)?.label.toUpperCase());
  if (clipWords[id] !== undefined) return clip(id);
  const label = spotNamed(id)?.label;
  return label === undefined ? null : clip("task", label.toUpperCase());
};
// The place a point is in: a shop or a landmark's hall.
const placeOf = (day: DayState): string | null =>
  roomAt(day.x, day.z)?.label ?? venueAt(day.x, day.z)?.label ?? null;

// The scenes that begin and finish the story's quests, by what is newly done, and by what changed in the day.
const doneScenes: Readonly<Record<string, SceneName>> = {
  "dash-finished": "dash-over",
  "purse-caught": "purse-caught",
  "purse-returned": "purse-returned",
  snatch: "snatch",
  speech: "speech-done",
  "wallet-found": "wallet-found",
  "wallet-returned": "wallet-returned",
};
export function sceneFor(before: DayState, after: DayState): Clip | null {
  if (!before.ended && after.ended)
    return after.cause === "beach"
      ? sceneOf("beach")
      : after.cause === "home"
        ? sceneOf("sleep")
        : null;
  for (const id of after.done) {
    const name = doneScenes[id];
    if (name !== undefined && !before.done.includes(id)) return sceneOf(name);
  }
  if (before.talk !== "speech" && after.talk === "speech")
    return sceneOf("speech");
  if (before.flat === null && after.flat !== null) return sceneOf("climb-in");
  if (before.gate === 0 && after.gate > 0) return sceneOf("tunnel");
  if (after.beat > before.beat)
    return sceneOf("beat", "QUEST DONE", questLine(before));
  if (before.paper === 0 && after.paper > 0) return sceneOf("paper");
  if (after.gigs > before.gigs) return sceneOf("gig-done");
  if (before.parcel === null && after.parcel !== null) return sceneOf("gig-on");
  if (before.line === null && after.line !== null) return sceneOf("ride-on");
  if (after.rides > before.rides && after.line === null)
    return sceneOf("ride-done");
  if (before.firstBuy < 0 && after.firstBuy >= 0) return sceneOf("trade");
  if (before.dash === 0 && after.dash > 0) return sceneOf("dash-off");
  const mate = after.crew.find((hero) => !before.crew.includes(hero));
  return mate === undefined
    ? null
    : sceneOf("joined", `${mateName(mate).toUpperCase()} JOINS YOU`);
}
// Where the next quest is, shown once the one before it is done.
export function nextFor(before: DayState, after: DayState): Clip | null {
  const quest = questOf(after);
  if (quest === null || quest === questOf(before) || after.ended) return null;
  const goal = questAt(after);
  if (goal === null || after.gate > 0) return null;
  // Close enough to see from here, it needs no showing.
  const away = Math.hypot(goal.x - after.x, goal.z - after.z);
  return away < 1_500 ? null : sceneOf("next", "", questLine(after));
}

// What a step from one moment of a day to the next calls for, if anything. `seen` holds the places already walked into today.
export function clipFor(
  before: DayState,
  after: DayState,
  seen: Set<string>,
): Clip | null {
  if (before.shot > 0 && after.shot === 0)
    return after.pocket > before.pocket ? clip("moonshot") : clip("rugged");
  if (!before.ended && after.ended && after.cause === "abducted")
    return clip("abducted");
  if (!invading(before) && invading(after)) return clip("saucers");
  const scene = sceneFor(before, after);
  if (scene !== null) return scene;
  const fresh = after.done.filter((id) => !before.done.includes(id));
  for (const id of fresh) {
    const found = finished(id);
    if (found !== null) return found;
  }
  const place = after.flat === null ? placeOf(after) : null;
  if (place === null || place === placeOf(before) || seen.has(place))
    return null;
  seen.add(place);
  return clip("enter", place.toUpperCase());
}

export interface Clips {
  // The clip playing and how far through it is (0 to 1), for the camera.
  current(): { readonly kind: ClipKind; readonly part: number } | null;
  playing(): boolean;
  // A new day: no places seen yet.
  reset(): void;
  skip(): void;
  step(dt: number): void;
  watch(before: DayState, after: DayState): void;
}

export function createClips(): Clips {
  const frame = element("clip", "div");
  const title = element("clip-title", "p");
  const line = element("clip-line", "p");
  let seen = new Set<string>();
  let now: { clip: Clip; at: number } | null = null;
  // What is shown after the one playing.
  let after: Clip | null = null;
  const tell = (): void => {
    if (now === null) return;
    const said = lineOf(now.clip, now.at / now.clip.length);
    if (line.textContent !== said) line.textContent = said;
  };
  const play = (found: Clip | null): void => {
    now = found === null ? null : { at: 0, clip: found };
    frame.hidden = found === null;
    // The talk waits its turn under a scene (`overlays.css`).
    document.body.dataset.scene = found === null ? "no" : "yes";
    title.textContent = found?.title ?? "";
    tell();
  };
  const stop = (): void => {
    const next = after;
    after = null;
    play(next);
  };
  frame.addEventListener("click", stop);
  return {
    current: () =>
      now === null
        ? null
        : { kind: now.clip.kind, part: Math.min(1, now.at / now.clip.length) },
    playing: () => now !== null,
    reset() {
      seen = new Set();
      after = null;
      play(null);
    },
    skip: stop,
    step(dt) {
      if (now === null) return;
      now.at += dt;
      if (now.at >= now.clip.length) stop();
      else tell();
    },
    watch(before, then) {
      if (now !== null) return;
      const found = clipFor(before, then, seen);
      const next = nextFor(before, then);
      after = found === null ? null : next;
      if (found !== null || next !== null) play(found ?? next);
    },
  };
}
