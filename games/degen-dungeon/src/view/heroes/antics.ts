import type { CreatureName } from "./shape.ts";
import type { Doing } from "./acts.ts";
import { hump, smooth } from "./springs.ts";

// What each of them gets up to when nobody is asking anything of it. Two seconds after it stops, the hero begins one of its own small
// habits, and drops it the moment it is wanted.
export interface Antic {
  readonly long: number;
  readonly play: (doing: Doing, t: number) => void;
}

const lookRound: Antic = {
  long: 2.6,
  play({ figure }, t) {
    const way = hump(t, 0, 1.3) - hump(t, 1.3, 2.6);
    figure.turn("head", -0.05, way * 0.75, way * 0.1);
    figure.turn("neck", 0, way * 0.4);
    figure.turn("body", 0, way * 0.22);
    figure.gaze(way, 0);
  },
};
const hopping: Antic = {
  long: 1.5,
  play({ figure }, t) {
    const jump = Math.abs(Math.sin((t / 1.5) * Math.PI * 3));
    figure.shift("root", 0, jump * 0.11, 0);
    figure.both("arm", -0.8 * jump, 0, 0.9 * jump);
    figure.both("ear", 0, 0, 0.4 * jump);
  },
};
const stretching: Antic = {
  long: 2.4,
  play({ figure }, t) {
    const k = hump(t, 0, 2.4);
    figure.turn("body", -0.25 * k);
    figure.turn("head", -0.4 * k);
    figure.turn("jaw", 0.7 * hump(t, 0.4, 1.8));
    figure.both("arm", -0.6 * k, 0, 1.3 * k);
    figure.both("wing", 0, -0.3 * k, 0.9 * k);
    figure.both("wingtip", 0, 0, 0.6 * k);
    figure.lids(hump(t, 0.3, 2.1), 0);
  },
};
const chaseTail: Antic = {
  long: 2.2,
  play({ figure }, t) {
    const k = smooth(t / 0.3) * smooth((2.2 - t) / 0.3);
    figure.turn("head", 0.1 * k, 1.1 * k);
    figure.turn("body", 0.05, 0.5 * k);
    figure.turn("tail.1", 0, -0.5 * k);
    figure.turn("tail.2", 0, (-0.5 + 0.3 * Math.sin(t * 9)) * k);
    figure.turn("tail.3", 0.2 * k, -0.6 * k);
  },
};
const liftLamp: Antic = {
  long: 2.6,
  play({ figure }, t) {
    const k = smooth(t / 0.5) * smooth((2.6 - t) / 0.5);
    figure.turn("arm.L", -1.7 * k, 0, 0.2 * k);
    figure.turn("fore.L", -0.3 * k);
    figure.turn("head", 0, (0.5 - 0.3 * Math.sin(t * 2.4)) * k);
    figure.gaze(0.6 * k, 0.2 * k);
  },
};
const tapHat: Antic = {
  long: 1.8,
  play({ figure }, t) {
    const k = smooth(t / 0.4) * smooth((1.8 - t) / 0.4);
    figure.turn("arm.R", -2.4 * k, 0, 0.35 * k);
    figure.turn("fore.R", (-1.1 + 0.16 * Math.sin(t * 20)) * k, 0, 0.4 * k);
    figure.turn("head", 0.08 * k, 0, 0.12 * k);
  },
};
const flex: Antic = {
  long: 2.8,
  play({ figure }, t) {
    const k = smooth(t / 0.5) * smooth((2.8 - t) / 0.5);
    const squeeze = 0.12 * Math.sin(t * 9);
    figure.both("arm", -0.2 * k, 0, (1.35 + squeeze) * k);
    figure.both("fore", 0, 0, (1.7 + squeeze) * k);
    figure.turn("head", 0, 0.5 * Math.sin(t * 2.2) * k);
    figure.stretch("body", 1 + 0.05 * k, 1);
  },
};
const scratch: Antic = {
  long: 2,
  play({ figure }, t) {
    const k = smooth(t / 0.4) * smooth((2 - t) / 0.4);
    figure.turn("arm.L", -2.3 * k, 0, -0.25 * k);
    figure.turn("fore.L", (-1.2 + 0.25 * Math.sin(t * 17)) * k);
    figure.turn("head", 0.15 * k, 0, -0.2 * k);
  },
};
const shakeWool: Antic = {
  long: 1.3,
  play({ figure }, t) {
    const k = hump(t, 0, 1.3);
    figure.turn("root", 0, 0, Math.sin(t * 38) * 0.14 * k);
    figure.turn("neck", 0, 0, Math.sin(t * 38 + 1) * 0.3 * k);
    figure.stretch("body", 1 + 0.06 * k, 1 + 0.06 * k);
    figure.lids(k, 0);
  },
};
const butt: Antic = {
  long: 1.7,
  play({ figure }, t) {
    const back = hump(t, 0, 1);
    const on = hump(t, 0.9, 1.4);
    figure.turn("neck", 0.5 * back + 0.35 * on);
    figure.turn("root", 0.08 * back);
    figure.shift("root", 0, 0, -0.07 * back + 0.13 * on);
  },
};

const wag: Antic = {
  long: 2,
  play({ figure }, t) {
    const k = hump(t, 0, 2);
    figure.turn("tail.1", 0.3 * k, Math.sin(t * 19) * 0.7 * k);
    figure.turn("tail.2", 0, Math.sin(t * 19 - 0.6) * 0.5 * k);
    figure.turn("root", 0, Math.sin(t * 19) * 0.07 * k);
    figure.turn("jaw", 0.35 * k);
    figure.turn("head", 0, 0, 0.18 * Math.sin(t * 3) * k);
  },
};
const snort: Antic = {
  long: 1.8,
  play({ figure }, t) {
    const back = hump(t, 0, 0.9);
    const on = hump(t, 0.75, 1.3);
    figure.turn("head", -0.3 * back + 0.42 * on);
    figure.stretch("body", 1 + 0.05 * back, 1 + 0.04 * back);
    figure.turn("jaw", 0.3 * on);
    figure.both("ear", 0, 0, 0.3 * on);
    figure.both("arm", -0.25 * back, 0, 0.35 * back);
  },
};
const groom: Antic = {
  long: 2.6,
  play({ figure }, t) {
    const k = smooth(t / 0.4) * smooth((2.6 - t) / 0.4);
    figure.turn("arm.R", -1.9 * k, 0, 0.5 * k);
    figure.turn("fore.R", (-1.5 + 0.2 * Math.sin(t * 9)) * k);
    figure.turn("head", (0.15 + 0.1 * Math.sin(t * 9)) * k, 0, -0.2 * k);
    figure.lids(0.8 * k, 0);
  },
};
const toss: Antic = {
  long: 1.6,
  play({ figure }, t) {
    const k = hump(t, 0, 1.6);
    figure.turn("head", -0.3 * k, Math.sin(t * 7) * 0.45 * k, 0.2 * k);
  },
};
const ponder: Antic = {
  long: 3,
  play({ figure }, t) {
    const k = smooth(t / 0.5) * smooth((3 - t) / 0.5);
    figure.turn("arm.L", -1.15 * k, 0, -0.45 * k);
    figure.turn("fore.L", -1.35 * k, 0, -0.35 * k);
    figure.turn("head", 0.1 * k, 0.12 * Math.sin(t * 2) * k);
    figure.lids(0.35 * k, 0);
  },
};
const scan: Antic = {
  long: 2.4,
  play({ figure }, t) {
    const k = hump(t, 0, 2.4);
    figure.turn("head", 0, Math.round(Math.sin(t * 3.2) * 2) * 0.4 * k);
    figure.both("ear", Math.sin(t * 14) * 0.4 * k);
    figure.gaze(Math.sin(t * 6.4), 0);
  },
};

export const antics: Readonly<Record<CreatureName, readonly Antic[]>> = {
  bit: [scan, hopping, lookRound],
  chip: [wag, scratch, lookRound],
  dip: [scratch, stretching, lookRound],
  hrimm: [flex, lookRound, scratch],
  lumen: [liftLamp, tapHat, lookRound],
  mint: [groom, stretching, lookRound],
  nib: [chaseTail, stretching, lookRound],
  omen: [ponder, tapHat, lookRound],
  rally: [snort, flex, lookRound],
  slip: [toss, hopping, lookRound],
  volt: [shakeWool, butt, lookRound],
};
