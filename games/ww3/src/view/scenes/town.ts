import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
} from "three";

import { lettering, paintedTexture } from "../canvas.ts";
import { clay, glow, metal, ownClay } from "../clay.ts";
import { createFolk, type Path } from "../folk.ts";
import type { Tape } from "../vhs.ts";
import { storeNames } from "./stores.ts";

// The wrestler's hometown at night, alive: a high street of painted shopfronts under flickering neon (the GM Café, the Mempool Arcade,
// the Drip Shop, the Tape Rental with a wall of nine TVs all playing TAPE-369, Block Realty), street lamps, a billboard for the big
// show, townsfolk walking the pavements and stopping at the windows, and hover-cars gliding down the road. Each hometown paints the
// street its own colours.

export interface Town {
  readonly group: Group;
  // Which hometown's colours (the rules' home number).
  set(home: number): void;
  update(time: number): void;
}

const signs = storeNames;

// The pavement's walkers: up and down the shopfronts, some stopping a while at a window.
const walkers: readonly Path[] = Array.from({ length: 26 }, (_, index) => {
  const lane = index % 3 === 0 ? -5.2 : index % 3 === 1 ? -4.2 : -3.7;
  const from = -15 + ((index * 7) % 13);
  return {
    from: [from, lane],
    pause: index % 4 === 0 ? 5 : 1.2,
    speed: 0.7 + (index % 5) * 0.18,
    to: [from + 8 + (index % 6) * 2, lane + (index % 4 === 0 ? -0.4 : 0)],
  };
});
const tints = [
  "#3a1f5a",
  "#5a2a1f",
  "#1f3a5a",
  "#2a4a2a",
  "#4a1f3a",
  "#1f4a4a",
  "#5a4a1f",
] as const;

function neon(text: string, colour: string): Mesh {
  const texture = paintedTexture(256, 64, (ink, width, height) => {
    ink.fillStyle = "#0b0716";
    ink.fillRect(0, 0, width, height);
    lettering(
      ink,
      text,
      width / 2,
      height / 2,
      30,
      colour,
      "Impact, sans-serif",
    );
  });
  return new Mesh(
    new PlaneGeometry(2.6, 0.65),
    new MeshBasicMaterial({ color: "#ffffff", fog: false, map: texture }),
  );
}

export function createTown(tapes: readonly Tape[]): Town {
  const group = new Group();
  const street = new Mesh(
    new PlaneGeometry(40, 30),
    clay("#26222c", { prints: 0.05 }),
  );
  street.rotation.x = -Math.PI / 2;
  street.receiveShadow = true;
  group.add(street);
  const walk = new Mesh(
    new BoxGeometry(40, 0.15, 3),
    clay("#4a4650", { prints: 0.05 }),
  );
  walk.position.set(0, 0.07, -4.5);
  group.add(walk);
  const folk = createFolk(walkers, 5);
  group.add(folk.mesh);
  const cars = [0, 1, 2].map((at) => {
    const car = new Group();
    const body = new Mesh(
      new BoxGeometry(2.2, 0.5, 1),
      ownClay(["#e0464a", "#3fb4e8", "#f2c74a"][at] ?? "#e0464a", {
        prints: 0.03,
      }),
    );
    const canopy = new Mesh(new BoxGeometry(1, 0.4, 0.8), glow("#9fdcff", 0.8));
    canopy.position.set(-0.2, 0.42, 0);
    const under = new Mesh(new BoxGeometry(1.8, 0.05, 0.8), glow("#ff7ab0", 2));
    under.position.y = -0.3;
    car.add(body, canopy, under);
    group.add(car);
    return car;
  });
  const neons: Mesh[] = [];
  const paints = signs.map((_, at) =>
    ownClay(tints[at % tints.length] ?? "#3a1f5a", { prints: 0.06 }),
  );
  signs.forEach((text, at) => {
    const x = -12 + at * 5.6;
    const front = new Mesh(new BoxGeometry(5.4, 7 + (at % 3), 3), paints[at]);
    front.position.set(x, (7 + (at % 3)) / 2, -7.5);
    front.castShadow = true;
    group.add(front);
    const sign = neon(text, at % 2 === 0 ? "#ff7ab0" : "#7ff0e0");
    sign.position.set(x, 4.2, -5.98);
    group.add(sign);
    neons.push(sign);
    if (text === "TAPE RENTAL") return;
    const window = new Mesh(
      new PlaneGeometry(3.6, 2),
      glow(at % 2 === 0 ? "#ffd27a" : "#9fd8ff", 0.7),
    );
    window.position.set(x, 1.6, -5.98);
    group.add(window);
  });
  // The electronics shop window: a wall of nine TVs.
  for (let row = 0; row < 3; row += 1)
    for (let col = 0; col < 3; col += 1) {
      const tape = tapes[(row + col) % tapes.length];
      const set = new Mesh(new BoxGeometry(0.95, 0.75, 0.3), metal("#18181c"));
      set.position.set(4.8 + (col - 1) * 1.05, 0.8 + row * 0.85, -5.7);
      group.add(set);
      const screen = new Mesh(
        new PlaneGeometry(0.82, 0.62),
        new MeshBasicMaterial({
          color: "#ffffff",
          fog: false,
          map: tape?.texture ?? null,
        }),
      );
      screen.position.set(set.position.x, set.position.y, -5.54);
      group.add(screen);
    }
  for (const x of [-9, -3, 3, 9]) {
    const pole = new Mesh(
      new CylinderGeometry(0.06, 0.08, 4.2, 8),
      metal("#3a3f4a"),
    );
    pole.position.set(x, 2.1, -3.2);
    group.add(pole);
    const lamp = new Mesh(
      new CylinderGeometry(0.25, 0.12, 0.3, 10),
      glow("#ffe2a8", 2.4),
    );
    lamp.position.set(x, 4.25, -3.2);
    group.add(lamp);
  }
  const billboard = paintedTexture(512, 256, (ink, width, height) => {
    ink.fillStyle = "#1a0a2a";
    ink.fillRect(0, 0, width, height);
    lettering(ink, "WW3", width / 2, height / 2 - 30, 110, "#f2c74a");
    lettering(ink, "GENESIS MANIA", width / 2, height / 2 + 70, 44, "#efe3c8");
  });
  const board = new Mesh(
    new PlaneGeometry(7, 3.5),
    new MeshBasicMaterial({ color: "#ffffff", fog: false, map: billboard }),
  );
  board.position.set(-2, 11.5, -9);
  group.add(board);
  return {
    group,
    update(time) {
      folk.update(time);
      cars.forEach((car, at) => {
        const span = 44;
        const x =
          ((((time * (5 + at * 2) + at * 15) % span) + span) % span) - span / 2;
        const toward = at % 2 === 0 ? 1 : -1;
        car.position.set(
          toward * x,
          1.4 + Math.sin(time * 2 + at) * 0.12,
          -2.9 + at * 0.45,
        );
        car.rotation.y = toward > 0 ? 0 : Math.PI;
      });
      // A sign now and then stutters, the way old neon does.
      neons.forEach((sign, at) => {
        sign.visible =
          Math.sin(time * 13 + at * 7) > -0.97 ||
          Math.floor(time * 3 + at) % 5 !== 0;
      });
    },
    set(home) {
      paints.forEach((paint, at) =>
        paint.color.set(tints[(home + at) % tints.length] ?? "#3a1f5a"),
      );
    },
  };
}
