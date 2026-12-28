import type { Names } from "../in-hand.ts";

// The controllers there are, as a browser tells of them: which of its buttons does what, and what each is called on it. Any gamepad the
// browser knows (`standard`: Xbox, PlayStation, Nintendo, and those made for phones) has its buttons in one order; an older one has the four
// round ones in another; and a joystick, or a board an arcade stick is wired to, has a trigger, and numbers.
export const acts = [
  "jump",
  "hug",
  "act",
  "vision",
  "run",
  "practise",
  "farther",
  "nearer",
  "pack",
  "start",
] as const;
export type Act = (typeof acts)[number];

export interface PadLike {
  readonly axes: readonly number[];
  readonly buttons: readonly {
    readonly pressed: boolean;
    readonly value?: number;
  }[];
  readonly connected: boolean;
  readonly id: string;
  readonly mapping: string;
}

type Kind = "joystick" | "old" | "standard";
// The place of each act's button, in the order of `acts`.
const places: Readonly<Record<Kind, readonly number[]>> = {
  joystick: [1, 3, 0, 2, 4, 5, 8, 9, 6, 7],
  old: [1, 2, 0, 3, 4, 5, 6, 7, 8, 9],
  standard: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
};
// What a standard one's buttons are called, in the order of `acts`.
const makes = {
  nintendo: "B A Y X L R ZL ZR − +",
  playstation: "✕ ○ □ △ L1 R1 L2 R2 Create Options",
  xbox: "A B X Y LB RB LT RT View Start",
} as const;

export function kindOf(pad: PadLike): Kind {
  if (pad.mapping === "standard") return "standard";
  return pad.buttons.length < 10 ||
    /stick|flight|hotas|throttle|attack|extreme|warthog|t\.?\d{4,5}/iu.test(
      pad.id,
    )
    ? "joystick"
    : "old";
}

const makeOf = (id: string): keyof typeof makes =>
  /054c|playstation|dual ?(?:shock|sense)|\bps[345]\b/iu.test(id)
    ? "playstation"
    : /057e|nintendo|switch|joy-?con|pro controller/iu.test(id)
      ? "nintendo"
      : "xbox";

// Where the button for something is on this one; null where it has none.
export function placeOf(pad: PadLike, act: Act): number | null {
  const place = places[kindOf(pad)][acts.indexOf(act)] ?? -1;
  return place >= 0 && place < pad.buttons.length ? place : null;
}

// The two that give the two answers, when there is a choice: those on the shoulders, or, on a stick with few buttons, the first two.
export const answersOf = (pad: PadLike): readonly [Act, Act] =>
  placeOf(pad, "practise") === null ? ["act", "jump"] : ["run", "practise"];

const called = new Map<string, Names>();
// What this one's buttons are called, for the lines that name a key.
export function namesOf(pad: PadLike): Names {
  const kind = kindOf(pad);
  const about = `${kind}|${String(pad.buttons.length)}|${pad.id}`;
  const before = called.get(about);
  if (before !== undefined) return before;
  const words = makes[makeOf(pad.id)].split(" ");
  const nameOf = (act: Act): string => {
    const place = placeOf(pad, act);
    // With no button for running, the stick pushed right over does it.
    if (place === null) return act === "run" ? "stick right over" : "?";
    return kind === "standard"
      ? (words[acts.indexOf(act)] ?? "?")
      : `button ${String(place + 1)}`;
  };
  const [first, second] = answersOf(pad);
  const names: Names = {
    "+": nameOf("nearer"),
    "-": nameOf("farther"),
    1: nameOf(first),
    2: nameOf(second),
    7: nameOf("practise"),
    E: nameOf("act"),
    Enter: nameOf("start"),
    H: nameOf("hug"),
    I: nameOf("pack"),
    P: nameOf("start"),
    Q: nameOf("vision"),
    Shift: nameOf("run"),
    Space: nameOf("jump"),
  };
  called.set(about, names);
  return names;
}
