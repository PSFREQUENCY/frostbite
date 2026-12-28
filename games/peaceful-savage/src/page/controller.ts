import { takeInHand } from "../in-hand.ts";
import type { Hands } from "./controls.ts";
import {
  type Act,
  acts,
  answersOf,
  kindOf,
  namesOf,
  type PadLike,
  placeOf,
} from "./pads.ts";
import type { Picker } from "./picker.ts";

// The player's hands on a controller or a joystick. It has no events of its own, so it is read once a frame. In a run the stick (or the
// cross, or a joystick's hat) walks, the other stick looks round, the triggers look nearer and farther, and each button is the key that does the same, pressed
// and let go of, so that whatever listens for keys hears it too: a card, something held up close, a film, the backpack. Over any of those,
// and out of a run, the stick is the arrows, and the two buttons on the shoulders go from button to button (`picker.ts`).
type KeyOf = readonly [code: string, key: string];
type Way = "down" | "left" | "right" | "up";
const arrows: Readonly<Record<Way, KeyOf>> = {
  down: ["ArrowDown", "ArrowDown"],
  left: ["ArrowLeft", "ArrowLeft"],
  right: ["ArrowRight", "ArrowRight"],
  up: ["ArrowUp", "ArrowUp"],
};
const keys = {
  act: ["KeyE", "e"],
  hug: ["KeyH", "h"],
  jump: ["Space", " "],
  pack: ["KeyI", "i"],
  start: ["KeyP", "p"],
  vision: ["KeyQ", "q"],
} as const satisfies Partial<Record<Act, KeyOf>>;
const answers: readonly KeyOf[] = [
  ["Digit1", "1"],
  ["Digit2", "2"],
];
const enter: KeyOf = ["Enter", "Enter"];
const escape: KeyOf = ["Escape", "Escape"];

// How far the stick is pushed before it counts (in a moment, where a push walks away from it, a good deal further), and right over; how far
// it must turn to be a new way; and how long an arrow is held before it is pressed again, and again.
const dead = 0.28;
const leaves = 0.7;
const over = 0.95;
const turned = Math.PI / 12;
const againAfter = 450;
const againEvery = 170;
// How often a walk is put right while the camera is turned round it, and a trigger is a press of its key over something held up.
const bendEvery = 120;

interface Push {
  readonly x: number;
  readonly y: number;
}

export interface Joined {
  // Whether the show after a run is what is going on.
  readonly after: () => boolean;
  readonly hands: Pick<
    Hands,
    "choosing" | "inMoment" | "practise" | "running" | "steer"
  >;
  // Where the other stick is (right and up), and how hard the triggers are pulled: nearer (up to 1) or farther (down to -1).
  readonly look: (push: Push, nearer: number) => void;
  readonly picker: Picker;
  // Whether those hands are on the run, or on the show after it: no pause.
  readonly playing: () => boolean;
}

// Whether the key being heard is one of a controller's own, and not from a keyboard.
let sending = false;
export const ours = (): boolean => sending;
const send = ([code, key]: KeyOf, down: boolean, repeat = false): void => {
  sending = true;
  document.body.dispatchEvent(
    new KeyboardEvent(down ? "keydown" : "keyup", {
      bubbles: true,
      cancelable: true,
      code,
      key,
      repeat,
    }),
  );
  sending = false;
};

const wayOf = (push: Push | null): Way | null => {
  if (push === null || Math.max(Math.abs(push.x), Math.abs(push.y)) < 0.5)
    return null;
  if (Math.abs(push.x) > Math.abs(push.y)) return push.x > 0 ? "right" : "left";
  return push.y > 0 ? "up" : "down";
};
const between = (a: Push, b: Push): number =>
  Math.abs(Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y));
const still: Push = { x: 0, y: 0 };

// Returns the function to call each frame, with the pads the browser lists and the time (milliseconds).
export function createController(
  to: Joined,
): (pads: readonly (PadLike | null)[], time: number) => void {
  const { hands, picker } = to;
  // What is down, and the key to let go of with it, if it is one.
  const held = new Map<Act, KeyOf | null>();
  // What a joystick's hat said when it was first seen: until it says something else, it is at rest.
  const rests = new Map<string, number>();
  let using = "";
  let sent: Push | null = null;
  let fast = false;
  let way: Way | null = null;
  // Whether that way was sent as an arrow, which is then let go of.
  let arrow = false;
  let nextAt = 0;
  let bentAt = 0;

  // A joystick's hat is an axis of its own, with eight ways round from straight up.
  const hatOf = (pad: PadLike): Push => {
    const said = pad.axes[9];
    if (said === undefined || kindOf(pad) === "standard") return still;
    const rest = rests.get(pad.id) ?? said;
    rests.set(pad.id, rest);
    if (said === rest || Math.abs(said) > 1.02) return still;
    const angle = (Math.round((said + 1) * 3.5) * Math.PI) / 4;
    return { x: Math.sin(angle), y: Math.cos(angle) };
  };
  const pull = (pad: PadLike, place: number | null): number => {
    const button = place === null ? undefined : pad.buttons[place];
    return button === undefined
      ? 0
      : Math.max(button.value ?? 0, button.pressed ? 1 : 0);
  };
  const down = (pad: PadLike, act: Act): boolean =>
    pull(pad, placeOf(pad, act)) > 0.35;
  const pushOf = (pad: PadLike): Push | null => {
    const cross = (place: number): number =>
      kindOf(pad) === "standard" && pull(pad, place) > 0.35 ? 1 : 0;
    const hat = hatOf(pad);
    const x = (pad.axes[0] ?? 0) + cross(15) - cross(14) + hat.x;
    const y = cross(12) - cross(13) - (pad.axes[1] ?? 0) + hat.y;
    return Math.hypot(x, y) < dead ? null : { x, y };
  };
  // (Only of a standard one is it known which the other stick is.)
  const lookOf = (pad: PadLike): Push => {
    if (kindOf(pad) !== "standard") return still;
    const at = { x: pad.axes[2] ?? 0, y: -(pad.axes[3] ?? 0) };
    return Math.hypot(at.x, at.y) < dead ? still : at;
  };
  const about = (pad: PadLike): boolean =>
    pushOf(pad) !== null ||
    lookOf(pad) !== still ||
    acts.some((act) => down(pad, act));

  const steer = (push: Push | null, hurry: boolean, bend = false): void => {
    const same =
      push === null || sent === null
        ? push === sent
        : between(push, sent) < turned;
    if (!bend && same && (hurry === fast || push === null)) return;
    sent = push;
    fast = hurry;
    hands.steer(push, hurry);
  };
  // The stick where there is nobody to walk: an arrow, or, where there is no use for arrows, on to the next button or back to the last.
  const point = (push: Push | null, time: number, picks: boolean): void => {
    const next = wayOf(push);
    if (next === way && (next === null || time < nextAt)) return;
    const again = next === way;
    if (!again && way !== null && arrow) send(arrows[way], false);
    nextAt = time + (again ? againEvery : againAfter);
    way = next;
    arrow = !picks;
    if (next === null) return;
    // (Choosing who leads, the player has left whatever was picked before: the button that goes on is for them.)
    if (!picks && picker.where() === "page") picker.drop();
    if (picks) picker.step(next === "right" || next === "down" ? 1 : -1);
    else send(arrows[next], true, again);
  };
  // What a button does as it goes down; returns the key to let go of afterwards, if it is one.
  const press = (pad: PadLike, act: Act, going: boolean): KeyOf | null => {
    const key = ((): KeyOf | null => {
      if (act === "farther" || act === "nearer") return null;
      const where = picker.where();
      const shoulder = act === "run" || act === "practise";
      // (Any key ends a film: those that go on, or back.)
      if (where === "film")
        return shoulder || act === "pack" || act === "vision"
          ? null
          : keys[act];
      if (going) {
        const answer = hands.choosing() ? answersOf(pad).indexOf(act) : -1;
        if (answer >= 0) return answers[answer] ?? null;
        if (act === "practise") hands.practise(-1);
        if (shoulder) return null;
        return act === "start" && to.after() ? enter : keys[act];
      }
      if (shoulder) {
        picker.step(act === "run" ? -1 : 1);
        return null;
      }
      if (act === "jump" && picker.press()) return null;
      if (act === "hug") return escape;
      if (act !== "jump" && act !== "start") return keys[act];
      // With nothing over the page and a run going on, it is a pause: either goes on with it.
      if (!hands.running()) return enter;
      return where === "page" ? keys.start : act === "jump" ? keys.jump : enter;
    })();
    if (key !== null) send(key, true);
    return key;
  };
  const letGo = (): void => {
    for (const key of held.values()) if (key !== null) send(key, false);
    held.clear();
    steer(null, false);
    point(null, 0, false);
    to.look(still, 0);
  };

  return (pads, time) => {
    const here = pads.filter((pad) => pad !== null && pad.connected);
    // The one in the player's hands is the one last touched.
    const pad =
      here.find((one) => one !== null && about(one) && one.id !== using) ??
      here.find((one) => one?.id === using) ??
      null;
    if (pad === null) {
      if (using !== "") {
        letGo();
        using = "";
        takeInHand(null);
      }
      return;
    }
    const active = about(pad);
    if (pad.id !== using) {
      if (!active) return;
      if (using !== "") letGo();
      using = pad.id;
    }
    if (active) takeInHand(namesOf(pad));
    const where = picker.where();
    const going = where === "page" && to.playing();
    const push = pushOf(pad);
    const zoom =
      pull(pad, placeOf(pad, "nearer")) - pull(pad, placeOf(pad, "farther"));
    if (going) {
      picker.drop();
      point(null, time, false);
      const far = push === null ? 0 : Math.hypot(push.x, push.y);
      const run = placeOf(pad, "run");
      const look = lookOf(pad);
      // A walk keeps its way while the camera comes round by itself; turned by hand, the way turns with it.
      const bend = look !== still && push !== null && time >= bentAt;
      if (bend) bentAt = time + bendEvery;
      steer(
        far < (hands.inMoment() ? leaves : dead) ? null : push,
        run === null ? far >= over : down(pad, "run"),
        bend,
      );
      to.look(look, zoom);
    } else {
      steer(null, false);
      to.look(still, 0);
      // (Let go of, a trigger is ready for the next pull at once.)
      if (Math.abs(zoom) <= 0.35) bentAt = 0;
      else if (where === "over" && time >= bentAt) {
        const closer: KeyOf = zoom > 0 ? ["Equal", "+"] : ["Minus", "-"];
        bentAt = time + bendEvery;
        send(closer, true);
        send(closer, false);
      }
      const picks = where === "pack" || (where === "page" && hands.running());
      point(where === "film" ? null : push, time, picks);
    }
    for (const act of acts) {
      const now = down(pad, act);
      const before = held.get(act);
      if (now && before === undefined) held.set(act, press(pad, act, going));
      else if (!now && before !== undefined) {
        held.delete(act);
        if (before !== null) send(before, false);
      }
    }
  };
}
