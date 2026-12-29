import { hash } from "../hash.ts";
import { dots, sweep } from "./pen.ts";
import { ring, words, type Sheet } from "./print.ts";

// Four of the posters: a cause, a warning, a moon and the lanterns.
export const frost: Sheet = (pen, w, h) => {
  pen.fillStyle = "#d9201f";
  pen.fillRect(0, 0, w, h);
  dots(pen, "#8d1013", w, h, w * 0.06);
  words(pen, "FREE", "Bungee", "#ffffff", w / 2, h * 0.17, w * 0.86, h * 0.24);
  // A raised fist holding a flake.
  pen.strokeStyle = "#ffffff";
  pen.lineCap = "round";
  pen.lineWidth = w * 0.035;
  for (let k = 0; k < 6; k += 1) {
    const way = (k / 6) * Math.PI * 2;
    const at = (out: number, turn = 0): readonly [number, number] => [
      w / 2 + Math.cos(way + turn) * w * out,
      h * 0.5 + Math.sin(way + turn) * w * out,
    ];
    pen.beginPath();
    pen.moveTo(w / 2, h * 0.5);
    pen.lineTo(...at(0.28));
    pen.moveTo(...at(0.17));
    pen.lineTo(...at(0.25, 0.32));
    pen.moveTo(...at(0.17));
    pen.lineTo(...at(0.25, -0.32));
    pen.stroke();
  }
  words(
    pen,
    "FROST!!!",
    "Bungee",
    "#ffe04a",
    w / 2,
    h * 0.84,
    w * 0.86,
    h * 0.2,
  );
};
export const keys: Sheet = (pen, w, h) => {
  sweep(pen, ["#0d2b52", "#0a1a33"], w, h);
  words(
    pen,
    "NEVER SHARE",
    "Bebas Neue",
    "#ffffff",
    w / 2,
    h * 0.16,
    w * 0.84,
    h * 0.2,
  );
  pen.strokeStyle = "#ffc94d";
  pen.lineWidth = w * 0.05;
  ring(pen, w * 0.34, h * 0.46, w * 0.13);
  pen.stroke();
  pen.beginPath();
  pen.moveTo(w * 0.47, h * 0.46);
  pen.lineTo(w * 0.84, h * 0.46);
  pen.moveTo(w * 0.7, h * 0.46);
  pen.lineTo(w * 0.7, h * 0.54);
  pen.moveTo(w * 0.81, h * 0.46);
  pen.lineTo(w * 0.81, h * 0.56);
  pen.stroke();
  words(
    pen,
    "YOUR KEYS",
    "Bungee",
    "#ffc94d",
    w / 2,
    h * 0.73,
    w * 0.84,
    h * 0.18,
  );
  words(
    pen,
    "NOT EVEN WITH US",
    "Bebas Neue",
    "#8fc7ff",
    w / 2,
    h * 0.9,
    w * 0.7,
    h * 0.07,
  );
};
export const moon: Sheet = (pen, w, h) => {
  sweep(pen, ["#0a0526", "#3a1a78", "#c9569b"], w, h);
  for (let k = 0; k < 70; k += 1) {
    pen.fillStyle = "#ffffff";
    ring(
      pen,
      hash(k, 1, 5) * w,
      hash(k, 2, 5) * h * 0.8,
      0.5 + hash(k, 3, 5) * 1.4,
    );
    pen.fill();
  }
  pen.fillStyle = "#fff0bd";
  ring(pen, w / 2, h * 0.45, w * 0.36);
  pen.fill();
  words(pen, "WEN", "Bungee", "#ffffff", w / 2, h * 0.13, w * 0.7, h * 0.18);
  words(pen, "MOON?", "Bungee", "#3a1a78", w / 2, h * 0.46, w * 0.62, h * 0.2);
  words(pen, "soon", "Pacifico", "#ffffff", w / 2, h * 0.88, w * 0.5, h * 0.12);
};
export const lanterns: Sheet = (pen, w, h) => {
  sweep(pen, ["#071426", "#12304a", "#2b5a68"], w, h);
  for (const [x, y, r] of [
    [0.24, 0.2, 0.09],
    [0.72, 0.13, 0.07],
    [0.55, 0.31, 0.11],
    [0.16, 0.43, 0.06],
    [0.86, 0.4, 0.08],
  ] as const) {
    pen.shadowColor = "#ff9a3c";
    pen.shadowBlur = w * 0.12;
    pen.fillStyle = "#ffb858";
    pen.beginPath();
    pen.roundRect(
      w * (x - r),
      h * y - w * r * 1.2,
      w * r * 2,
      w * r * 2.4,
      w * r * 0.7,
    );
    pen.fill();
    pen.shadowBlur = 0;
    pen.fillStyle = "#ffe9b8";
    pen.fillRect(w * (x - r * 0.5), h * y + w * r * 0.9, w * r, w * 0.02);
  }
  words(
    pen,
    "Lanterns",
    "Pacifico",
    "#ffe3a6",
    w / 2,
    h * 0.6,
    w * 0.84,
    h * 0.2,
  );
  words(
    pen,
    "AFTER DARK",
    "Bebas Neue",
    "#ffffff",
    w / 2,
    h * 0.77,
    w * 0.8,
    h * 0.13,
  );
  words(
    pen,
    "WRITE A WISH. LET IT GO.",
    "Bebas Neue",
    "#9fd0d6",
    w / 2,
    h * 0.9,
    w * 0.8,
    h * 0.06,
  );
};
