import { fit, neonWords, sweep } from "./pen.ts";
import { ring, words, type Sheet } from "./print.ts";

// Four of the posters: a lost seed phrase, a rug, a good morning and a room.
export const lost: Sheet = (pen, w, h) => {
  pen.fillStyle = "#f4efe2";
  pen.fillRect(0, 0, w, h);
  words(
    pen,
    "LOST:",
    "Permanent Marker",
    "#c0201c",
    w / 2,
    h * 0.12,
    w * 0.8,
    h * 0.16,
  );
  // Twelve blanks where the words should be.
  pen.strokeStyle = "#2b2b2b";
  pen.lineWidth = 2;
  for (let k = 0; k < 12; k += 1) {
    const [x, y] = [
      w * (0.12 + (k % 3) * 0.27),
      h * (0.27 + Math.floor(k / 3) * 0.075),
    ];
    pen.strokeRect(x, y, w * 0.23, h * 0.05);
  }
  words(
    pen,
    "SEED PHRASE",
    "Permanent Marker",
    "#1b1b1b",
    w / 2,
    h * 0.68,
    w * 0.84,
    h * 0.12,
  );
  words(
    pen,
    "REWARD",
    "Bebas Neue",
    "#c0201c",
    w / 2,
    h * 0.79,
    w * 0.6,
    h * 0.1,
  );
  // Strips to tear off along the foot, two of them gone.
  for (let k = 0; k < 8; k += 1) {
    if (k === 2 || k === 5) continue;
    pen.strokeRect(w * (0.02 + k * 0.12), h * 0.87, w * 0.11, h * 0.12);
  }
};
export const rug: Sheet = (pen, w, h) => {
  sweep(pen, ["#160a2c", "#4a1050", "#c22a4a"], w, h);
  pen.fillStyle = "rgba(255, 220, 160, 0.13)";
  for (const lean of [-0.5, 0, 0.5]) {
    pen.beginPath();
    pen.moveTo(w / 2, h * 0.95);
    pen.lineTo(w * (0.5 + lean) - w * 0.14, 0);
    pen.lineTo(w * (0.5 + lean) + w * 0.14, 0);
    pen.fill();
  }
  words(
    pen,
    "TONIGHT",
    "Bebas Neue",
    "#ffd166",
    w / 2,
    h * 0.11,
    w * 0.8,
    h * 0.13,
  );
  neonWords(
    pen,
    fit(pen, "THE RUG", "Tilt Neon", w * 0.84, h * 0.3),
    "Tilt Neon",
    "#ff4fa3",
    w / 2,
    h * 0.36,
  );
  words(pen, "PULLS", "Bungee", "#ffffff", w / 2, h * 0.58, w * 0.8, h * 0.18);
  // The rug, going.
  for (let k = 0; k < 9; k += 1) {
    pen.fillStyle = k % 2 === 0 ? "#ffd166" : "#0fb5a6";
    pen.fillRect(
      w * (0.08 + k * 0.095),
      h * (0.76 + Math.sin(k * 0.9) * 0.03),
      w * 0.09,
      h * 0.14,
    );
  }
};
export const morning: Sheet = (pen, w, h) => {
  pen.fillStyle = "#ffcf3f";
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = "#ffb11a";
  for (let k = 0; k < 24; k += 2) {
    pen.beginPath();
    pen.moveTo(w / 2, h * 0.42);
    pen.arc(
      w / 2,
      h * 0.42,
      h,
      (k / 24) * Math.PI * 2,
      ((k + 1) / 24) * Math.PI * 2,
    );
    pen.fill();
  }
  pen.fillStyle = "#ffffff";
  ring(pen, w / 2, h * 0.42, w * 0.36);
  pen.fill();
  words(pen, "GM", "Bungee", "#e2442b", w / 2, h * 0.43, w * 0.52, h * 0.3);
  words(
    pen,
    "SAY IT BACK",
    "Pacifico",
    "#3a1d12",
    w / 2,
    h * 0.84,
    w * 0.84,
    h * 0.16,
  );
};
export const room: Sheet = (pen, w, h) => {
  pen.fillStyle = "#e6f0ea";
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = "#1f6b57";
  pen.fillRect(0, 0, w, h * 0.3);
  words(
    pen,
    "ROOM FOR RENT",
    "Bebas Neue",
    "#ffffff",
    w / 2,
    h * 0.155,
    w * 0.86,
    h * 0.24,
    2,
  );
  // The room, from above: a bed, a door and not much else.
  pen.strokeStyle = "#1f6b57";
  pen.lineWidth = 5;
  pen.strokeRect(w * 0.2, h * 0.36, w * 0.6, h * 0.32);
  pen.strokeRect(w * 0.25, h * 0.4, w * 0.26, h * 0.2);
  pen.strokeRect(w * 0.27, h * 0.41, w * 0.22, h * 0.05);
  pen.beginPath();
  pen.arc(w * 0.8, h * 0.68, w * 0.2, Math.PI, Math.PI * 1.5);
  pen.stroke();
  words(
    pen,
    "2 DUN/WK",
    "Bungee",
    "#e2442b",
    w / 2,
    h * 0.79,
    w * 0.8,
    h * 0.12,
  );
  words(
    pen,
    "NO ICE. SOME ICE.",
    "Permanent Marker",
    "#1b1b1b",
    w / 2,
    h * 0.92,
    w * 0.8,
    h * 0.08,
  );
};
