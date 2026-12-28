import { NoColorSpace, type CanvasTexture } from "three";

import { hash } from "./hash.ts";
import { canvasOf } from "./textures.ts";

// The walls of the low buildings, painted in code to read as real ones: a picture is four bays across and four floors up, each bay a
// window set back in the wall (a shadowed reveal, a slim frame, two panes of glass catching the sky, a sill), the floors marked by slab
// edges, and the wall itself rendered concrete or, where the borough is brick, laid in courses. Most windows are plain glass, some show
// curtains, and a few are cracked or boarded up. The same bays light up at night, and a second picture says what is glass (smooth and
// reflective) and what is wall (rough).
const size = 512;
const bay = size / 4;
type Window = "boarded" | "broken" | "curtain" | "glass";
const windowOf = (seed: number, index: number): Window => {
  const roll = hash(seed, index, 41);
  return roll < 0.04
    ? "boarded"
    : roll < 0.09
      ? "broken"
      : roll < 0.32
        ? "curtain"
        : "glass";
};
const curtains = [
  "#c98a9a",
  "#d8b77a",
  "#7fb5a6",
  "#a99cc7",
  "#c99272",
] as const;
// Where the window is in its bay (pixels).
const pane = { h: 82, w: 70, x: 29, y: 22 } as const;

// Brick where the wall is red or brown enough, rendered concrete otherwise.
const brick = (wall: string): boolean => {
  const red = Number.parseInt(wall.slice(1, 3), 16);
  const blue = Number.parseInt(wall.slice(5, 7), 16);
  return red - blue > 50 && red < 200;
};

function wallOf(
  context: CanvasRenderingContext2D,
  wall: string,
  seed: number,
): void {
  context.fillStyle = wall;
  context.fillRect(0, 0, size, size);
  if (brick(wall)) {
    for (let row = 0; row < size / 8; row += 1) {
      for (let k = 0; k < size / 24 + 1; k += 1) {
        const shade = hash(seed, row * 40 + k, 9);
        context.fillStyle = `rgba(${shade > 0.5 ? "255,255,255" : "0,0,0"}, ${String(Math.abs(shade - 0.5) * 0.18)})`;
        context.fillRect(k * 24 - (row % 2) * 12, row * 8, 23, 7);
      }
      context.fillStyle = "rgba(220, 210, 200, 0.35)";
      context.fillRect(0, row * 8 + 7, size, 1);
    }
    return;
  }
  // The grain of render: small speckles, light and dark, and a few long streaks under the sills.
  for (let k = 0; k < 2_600; k += 1) {
    const light = hash(seed, k, 3) > 0.5;
    context.fillStyle = light
      ? "rgba(255, 255, 255, 0.07)"
      : "rgba(0, 0, 0, 0.07)";
    context.fillRect(hash(seed, k, 4) * size, hash(seed, k, 5) * size, 2, 2);
  }
}

function windowAt(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: Window,
  seed: number,
): void {
  const { h, w } = pane;
  const [wx, wy] = [x + pane.x, y + pane.y];
  // The reveal: the wall turning in, in shadow above and to one side.
  context.fillStyle = "rgba(0, 0, 0, 0.45)";
  context.fillRect(wx - 6, wy - 6, w + 12, h + 10);
  context.fillStyle = "#2f3136";
  context.fillRect(wx - 3, wy - 3, w + 6, h + 4);
  if (kind === "boarded") {
    for (let plank = 0; plank < 5; plank += 1) {
      context.fillStyle = plank % 2 === 0 ? "#8b7356" : "#7c6449";
      context.fillRect(wx, wy + plank * (h / 5), w, h / 5 - 2);
    }
  } else {
    for (const half of [0, 1]) {
      const px = wx + half * (w / 2 + 1);
      const sky = context.createLinearGradient(0, wy, 0, wy + h);
      sky.addColorStop(0, "#b8cfe2");
      sky.addColorStop(0.45, "#6f8aa6");
      sky.addColorStop(1, "#2c3c52");
      context.fillStyle = sky;
      context.fillRect(px, wy, w / 2 - 1, h);
      if (kind === "curtain") {
        context.fillStyle =
          curtains[Math.floor(hash(seed, x, y) * curtains.length)] ?? "#d8b77a";
        context.globalAlpha = 0.75;
        context.fillRect(half === 0 ? px : px + w / 2 - 15, wy, 14, h);
        context.globalAlpha = 1;
      }
    }
    context.fillStyle = "rgba(255, 255, 255, 0.16)";
    context.beginPath();
    context.moveTo(wx + 6, wy + h);
    context.lineTo(wx + 26, wy);
    context.lineTo(wx + 36, wy);
    context.lineTo(wx + 16, wy + h);
    context.fill();
  }
  if (kind === "broken") {
    context.strokeStyle = "rgba(240, 246, 255, 0.85)";
    context.lineWidth = 1.2;
    const [cx, cy] = [wx + w * 0.3, wy + h * 0.3];
    for (let crack = 0; crack < 8; crack += 1) {
      const angle = crack * 0.8 + hash(seed, crack, 3);
      context.beginPath();
      context.moveTo(cx, cy);
      context.lineTo(cx + Math.cos(angle) * 26, cy + Math.sin(angle) * 26);
      context.stroke();
    }
  }
  // The frame's middle bar and the sill below, light on top and shadowed under.
  context.fillStyle = "#3a3c42";
  context.fillRect(wx + w / 2 - 1, wy, 3, h);
  context.fillStyle = "#d9d6cf";
  context.fillRect(wx - 6, wy + h + 2, w + 12, 5);
  context.fillStyle = "rgba(0, 0, 0, 0.3)";
  context.fillRect(wx - 6, wy + h + 7, w + 12, 4);
}

// A borough's walls by day, or the same bays as light at night (lit windows warm or cool, the rest black) for the emissive map.
export function facade(
  seed: number,
  wall: string,
  trim: string | null,
  night: boolean,
): CanvasTexture | null {
  return canvasOf(size, size, (context) => {
    if (night) {
      context.fillStyle = "#000000";
      context.fillRect(0, 0, size, size);
    } else wallOf(context, wall, seed);
    for (let row = 0; row < 4; row += 1) {
      for (let column = 0; column < 4; column += 1) {
        const index = row * 4 + column;
        const kind = windowOf(seed, index);
        const [x, y] = [column * bay, row * bay];
        if (!night) windowAt(context, x, y, kind, seed + index);
        else if (
          kind !== "boarded" &&
          kind !== "broken" &&
          hash(seed, x, y) < 0.45
        ) {
          context.fillStyle =
            kind === "curtain"
              ? "#ffc98a"
              : hash(seed, y, x) < 0.7
                ? "#fff0c8"
                : "#cfefff";
          context.fillRect(x + pane.x, y + pane.y, pane.w, pane.h);
        }
      }
      // The slab edge at each floor.
      context.fillStyle = night
        ? (trim ?? "#000000")
        : "rgba(255, 255, 255, 0.22)";
      context.fillRect(
        0,
        row * bay + bay - 6,
        size,
        night && trim === null ? 0 : 4,
      );
      if (!night) {
        context.fillStyle = "rgba(0, 0, 0, 0.18)";
        context.fillRect(0, row * bay + bay - 2, size, 2);
      }
    }
  });
}

// How rough each part of the wall is and how much it mirrors (three.js reads roughness from green and metalness from blue): the glass
// smooth and half a mirror, the frames in between, the wall rough.
export const wallFinish = (): CanvasTexture | null => {
  const picture = canvasOf(size, size, (context) => {
    context.fillStyle = "rgb(0, 225, 0)";
    context.fillRect(0, 0, size, size);
    for (let row = 0; row < 4; row += 1)
      for (let column = 0; column < 4; column += 1) {
        const [wx, wy] = [column * bay + pane.x, row * bay + pane.y];
        context.fillStyle = "rgb(0, 110, 60)";
        context.fillRect(wx - 3, wy - 3, pane.w + 6, pane.h + 4);
        context.fillStyle = "rgb(0, 18, 150)";
        context.fillRect(wx, wy, pane.w, pane.h);
      }
  });
  if (picture !== null) picture.colorSpace = NoColorSpace;
  return picture;
};
