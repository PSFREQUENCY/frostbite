import type { Antic } from "./antics.ts";
import type { Figure } from "./figure.ts";
import { hump, smooth } from "./springs.ts";

// More of what the heroes get up to when left standing, a few to each kind of body, so that every one of them has nine and no two in a
// row are alike: those on two legs wave, dance, box and play a guitar that is not there; those on four paw, bow, rear and shake.
const during = (t: number, long: number, ease = 0.4): number =>
  smooth(t / ease) * smooth((long - t) / ease);
const antic = (
  long: number,
  play: (figure: Figure, t: number, k: number) => void,
): Antic => ({
  long,
  play: ({ figure }, t) => play(figure, t, during(t, long)),
});

export const wave = antic(2.4, (figure, t, k) => {
  figure.turn("arm.R", -0.5 * k, 0, 2.5 * k);
  figure.turn("fore.R", 0, 0, (0.35 + 0.5 * Math.sin(t * 11)) * k);
  figure.turn("head", -0.06 * k, 0, -0.16 * k);
  figure.lids(0, k);
});
export const twoStep = antic(4, (figure, t, k) => {
  const beat = Math.sin(t * 6.2);
  const up = Math.abs(beat);
  figure.shift("root", beat * 0.07 * k, up * 0.035 * k, 0);
  figure.turn("root", 0, beat * 0.2 * k, beat * 0.09 * k);
  figure.turn("body", 0.05 * k, -beat * 0.24 * k, -beat * 0.12 * k);
  figure.turn("head", 0.12 * up * k, 0, beat * 0.14 * k);
  figure.both("arm", (-0.7 + 0.4 * beat) * k, 0, 0.5 * k);
  figure.both("fore", (-1.2 + 0.3 * Math.sin(t * 12.4)) * k);
  figure.lids(0, 0.8 * k);
});
export const airGuitar = antic(3.6, (figure, t, k) => {
  const nod = Math.sin(t * 13);
  figure.turn("body", -0.12 * k, 0.2 * k);
  figure.turn("arm.L", -1.05 * k, 0, 0.75 * k);
  figure.turn("fore.L", -0.9 * k, 0, 0.3 * Math.sin(t * 3) * k);
  figure.turn("arm.R", (-0.45 + 0.24 * nod) * k, 0, 0.2 * k);
  figure.turn("fore.R", -1.25 * k, 0, 0.5 * k);
  figure.turn("head", (0.12 + 0.26 * nod) * k);
  figure.turn("tail.1", 0, 0.4 * nod * k);
});
export const shadowBox = antic(3, (figure, t, k) => {
  const left = Math.max(0, Math.sin(t * 9));
  const right = Math.max(0, -Math.sin(t * 9));
  figure.shift("root", 0, Math.abs(Math.sin(t * 9)) * 0.03 * k, 0);
  figure.turn("body", 0.1 * k, (right - left) * 0.42 * k);
  figure.turn("arm.L", (-0.75 - 0.75 * left) * k, 0, 0.15 * k);
  figure.turn("fore.L", (-2 + 1.9 * left) * k);
  figure.turn("arm.R", (-0.75 - 0.75 * right) * k, 0, 0.15 * k);
  figure.turn("fore.R", (-2 + 1.9 * right) * k);
  figure.turn("head", 0.1 * k, (left - right) * 0.12 * k);
});
export const checkTime = antic(2.6, (figure, t, k) => {
  figure.turn("arm.L", -0.95 * k, 0, -0.2 * k);
  figure.turn("fore.L", -1.5 * k, 0, -0.45 * k);
  figure.turn("head", 0.4 * k, 0.28 * k);
  figure.gaze(0.4 * k, -0.6 * k);
  // And taps a foot over it.
  figure.turn("foot.R", -0.35 * Math.max(0, Math.sin(t * 12)) * k);
});
export const shrug = antic(1.9, (figure, t, k) => {
  const up = hump(t, 0.2, 1.7);
  figure.both("arm", -0.3 * k, 0, (0.5 + 0.25 * up) * k);
  figure.both("fore", -1.1 * k, 0, 0.8 * k);
  figure.shift("body", 0, 0.03 * up, 0);
  figure.turn("head", -0.05 * k, 0, 0.25 * up);
});
export const bow = antic(2.2, (figure, _t, k) => {
  figure.turn("body", 0.75 * k);
  figure.turn("head", 0.2 * k);
  figure.turn("arm.R", 0.4 * k, 0, -0.5 * k);
  figure.turn("fore.R", -1.3 * k);
  figure.turn("arm.L", 0.5 * k, 0, 0.9 * k);
});
export const starGaze = antic(3, (figure, t, k) => {
  figure.turn("head", -0.62 * k, 0.2 * Math.sin(t * 1.4) * k);
  figure.turn("neck", -0.2 * k);
  figure.turn("arm.R", -1.7 * k, 0, 0.35 * k);
  figure.turn("fore.R", -0.95 * k, 0, 0.2 * k);
  figure.gaze(0, 0.8 * k);
});
export const blowHands = antic(2.6, (figure, t, k) => {
  const rub = Math.sin(t * 16) * 0.12;
  figure.both("arm", -0.85 * k, 0, -0.32 * k);
  figure.turn("fore.L", (-1.5 + rub) * k);
  figure.turn("fore.R", (-1.5 - rub) * k);
  figure.turn("head", 0.28 * k);
  figure.turn("body", 0.1 * k, 0, 0.02 * Math.sin(t * 34) * k);
});

// On four legs.
export const pawGround = antic(2.4, (figure, t, k) => {
  const scrape = Math.sin(t * 8);
  figure.turn("fleg.R", (-0.35 - 0.4 * scrape) * k);
  figure.turn("fshin.R", (0.5 + 0.35 * scrape) * k);
  figure.turn("neck", 0.3 * k);
  figure.turn("head", 0.15 * k);
});
export const playBow = antic(2.4, (figure, t, k) => {
  figure.turn("root", 0.34 * k);
  figure.shift("root", 0, -0.07 * k, 0);
  figure.both("fleg", -0.85 * k);
  figure.turn("neck", -0.5 * k);
  figure.turn("tail.1", -0.4 * k, 0.6 * Math.sin(t * 15) * k);
});
export const rear = antic(2, (figure, t) => {
  const k = hump(t, 0, 2);
  figure.turn("root", -0.7 * k);
  figure.shift("root", 0, 0.08 * k, -0.06 * k);
  figure.both("bleg", 0.6 * k);
  figure.turn("fleg.L", (-0.6 + 0.3 * Math.sin(t * 12)) * k);
  figure.turn("fleg.R", (-0.6 - 0.3 * Math.sin(t * 12)) * k);
  figure.both("fshin", 1.1 * k);
  figure.turn("neck", 0.2 * k);
});
export const sniff = antic(2.8, (figure, t, k) => {
  figure.turn("neck", 0.75 * k, 0.4 * Math.sin(t * 1.9) * k);
  figure.turn("head", (0.35 + 0.06 * Math.sin(t * 22)) * k);
  figure.both("ear", 0, 0, 0.25 * k);
});
export const kickBack = antic(1.6, (figure, t) => {
  const k = hump(t, 0.2, 1.1);
  figure.turn("root", 0.3 * k);
  figure.both("bleg", 0.9 * k);
  figure.both("bshin", -0.5 * k);
  figure.turn("neck", 0.35 * k);
});
export const swish = antic(2.6, (figure, t, k) => {
  figure.turn("tail.1", 0.2 * k, Math.sin(t * 7) * 0.8 * k);
  figure.turn("tail.2", 0, Math.sin(t * 7 - 0.7) * 0.7 * k);
  figure.turn("head", 0, 0.7 * Math.sin(t * 2.4) * k, 0.1 * k);
});
