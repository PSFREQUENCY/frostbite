import {
  EquirectangularReflectionMapping,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  type CanvasTexture,
} from "three";

import { hash } from "./hash.ts";
import { canvasOf } from "./textures.ts";

// The skyline's surfaces, painted in code: curtain-wall glass (four panels across and four floors up to a picture, each floor a band of
// spandrel and a row of tall panes between slim mullions), how rough each part of it is, which panes are lit at night, and the sky it
// reflects (a sunset over a city's lights, so towers show each other). White shells and fins are a glazed white, and the crowns neon.
// Where the page has no canvas there are no pictures, and the surfaces keep their plain colours.
const size = 512;
const panels = 4;
const floors = 4;
// How tall one floor is, and how wide one pane (metres): the picture is four of each.
export const floorHeight = 3.6;
export const paneWidth = 3;

type Part = (
  x: number,
  y: number,
  w: number,
  h: number,
  column: number,
  row: number,
) => void;
// Paints every pane and its spandrel below it.
function eachPane(spandrel: (y: number, h: number) => void, pane: Part): void {
  const w = size / panels;
  const h = size / floors;
  for (let row = 0; row < floors; row += 1) {
    spandrel(row * h, h * 0.18);
    for (let column = 0; column < panels; column += 1)
      pane(column * w + 2, row * h + h * 0.18, w - 4, h * 0.82, column, row);
  }
}

const curtainWall = (): CanvasTexture | null =>
  canvasOf(size, size, (context) => {
    context.fillStyle = "#c9d2da";
    context.fillRect(0, 0, size, size);
    eachPane(
      (y, h) => {
        context.fillStyle = "#56606b";
        context.fillRect(0, y, size, h);
        context.fillStyle = "#8d99a6";
        context.fillRect(0, y + h - 3, size, 3);
      },
      (x, y, w, h, column, row) => {
        // The sky in each pane, lighter at its top, and no two panes quite the same.
        const shift = hash(column, row, 5) * 26 - 13;
        const pane = context.createLinearGradient(0, y, 0, y + h);
        pane.addColorStop(
          0,
          `rgb(${String(150 + shift)}, ${String(178 + shift)}, ${String(204 + shift)})`,
        );
        pane.addColorStop(
          1,
          `rgb(${String(58 + shift)}, ${String(78 + shift)}, ${String(102 + shift)})`,
        );
        context.fillStyle = pane;
        context.fillRect(x, y, w, h);
        context.fillStyle = "rgba(255, 255, 255, 0.18)";
        context.fillRect(x + w * 0.12, y, w * 0.08, h);
      },
    );
  });

// Rough where it is metal and spandrel, smooth where it is glass (three.js reads roughness from green).
const roughness = (): CanvasTexture | null => {
  const picture = canvasOf(size, size, (context) => {
    context.fillStyle = "rgb(0, 130, 0)";
    context.fillRect(0, 0, size, size);
    eachPane(
      (y, h) => {
        context.fillStyle = "rgb(0, 150, 0)";
        context.fillRect(0, y, size, h);
      },
      (x, y, w, h) => {
        context.fillStyle = "rgb(0, 14, 0)";
        context.fillRect(x, y, w, h);
      },
    );
  });
  if (picture !== null) picture.colorSpace = NoColorSpace;
  return picture;
};

// The panes lit at night: some warm, some cool, some dark, with the lit ones showing a ceiling and a figure or two.
const nightPanes = (seed: number): CanvasTexture | null =>
  canvasOf(size, size, (context) => {
    context.fillStyle = "#000000";
    context.fillRect(0, 0, size, size);
    eachPane(
      () => undefined,
      (x, y, w, h, column, row) => {
        const roll = hash(seed, column + row * panels, 13);
        if (roll < 0.35) return;
        context.fillStyle =
          roll < 0.7 ? "#ffd59a" : roll < 0.9 ? "#a8ecff" : "#ff9ee6";
        context.fillRect(x, y, w, h);
        context.fillStyle = "rgba(0, 0, 0, 0.35)";
        context.fillRect(x, y + h * 0.82, w, h * 0.18);
        if (roll > 0.8)
          context.fillRect(x + w * 0.4, y + h * 0.45, w * 0.12, h * 0.4);
      },
    );
  });

// The sky the glass reflects: the day's sky over a band of city at the horizon (lit towers in silhouette), and the hazy city below.
export const reflectedSky = (): CanvasTexture | null => {
  const picture = canvasOf(1024, 512, (context) => {
    const sky = context.createLinearGradient(0, 0, 0, 256);
    sky.addColorStop(0, "#3d5a8c");
    sky.addColorStop(0.7, "#a9c3e0");
    sky.addColorStop(1, "#ffd2a8");
    context.fillStyle = sky;
    context.fillRect(0, 0, 1024, 256);
    for (let k = 0; k < 90; k += 1) {
      const w = 6 + hash(k, 1, 3) * 22;
      const h = 10 + hash(k, 2, 3) * 70;
      const x = hash(k, 3, 3) * 1024;
      context.fillStyle = k % 3 === 0 ? "#2a3550" : "#3a4868";
      context.fillRect(x, 256 - h, w, h);
      context.fillStyle = "rgba(255, 220, 160, 0.7)";
      for (let y = 256 - h + 4; y < 252; y += 7)
        context.fillRect(x + 2, y, w - 4, 2);
    }
    // Below the horizon, the city's haze and its streets, not black: towers seen from above still catch light.
    const ground = context.createLinearGradient(0, 256, 0, 512);
    ground.addColorStop(0, "#8a8fa6");
    ground.addColorStop(0.4, "#5d6380");
    ground.addColorStop(1, "#3a3f55");
    context.fillStyle = ground;
    context.fillRect(0, 256, 1024, 256);
  });
  if (picture !== null) picture.mapping = EquirectangularReflectionMapping;
  return picture;
};

export interface Skins {
  readonly glass: MeshStandardMaterial;
  readonly neon: MeshBasicMaterial;
  readonly shell: MeshStandardMaterial;
  // The sky every shiny surface in the city reflects.
  readonly sky: CanvasTexture | null;
  // How dark it is (0 day, 1 night): panes light up and the crowns glow brighter.
  night(part: number): void;
}
let made: Skins | null = null;
// One set for the whole city, made the first time it is asked for.
export const skins = (): Skins => {
  made ??= createSkins();
  return made;
};
function createSkins(): Skins {
  const sky = reflectedSky();
  const glass = new MeshStandardMaterial({
    color: "#ffffff",
    emissive: "#ffffff",
    emissiveIntensity: 0,
    envMap: sky,
    envMapIntensity: 1.5,
    metalness: 0.55,
    roughness: 1,
    vertexColors: true,
  });
  glass.name = "tower-glass";
  const map = curtainWall();
  const rough = roughness();
  const lit = nightPanes(7);
  if (map === null || rough === null || lit === null) {
    glass.color.set("#7f95ab");
    glass.roughness = 0.15;
  } else {
    glass.map = map;
    glass.roughnessMap = rough;
    glass.emissiveMap = lit;
  }
  const shell = new MeshStandardMaterial({
    color: "#eef1f4",
    envMap: sky,
    envMapIntensity: 0.8,
    metalness: 0.1,
    roughness: 0.32,
  });
  shell.name = "tower-shell";
  // Neon is its own light: drawn in each crown's colour, unlit, and brightest at night.
  const neon = new MeshBasicMaterial({
    color: "#b3b3b3",
    toneMapped: false,
    vertexColors: true,
  });
  neon.name = "tower-neon";
  return {
    glass,
    neon,
    night(part) {
      glass.emissiveIntensity = part * 1.2;
      glass.envMapIntensity = 1.5 - part * 1.1;
      shell.envMapIntensity = 0.8 - part * 0.6;
      neon.color.setScalar(0.7 + part * 0.3);
    },
    shell,
    sky,
  };
}

// The tall windows of the round halls: dark glass that gives back the sky by day, and glows warm by night (`blocks.ts` turns it up).
let tall: MeshStandardMaterial | null = null;
export const hallGlass = (): MeshStandardMaterial =>
  (tall ??= new MeshStandardMaterial({
    color: "#1a2733",
    emissive: "#ffcf8a",
    emissiveIntensity: 0,
    envMap: skins().sky,
    envMapIntensity: 1.5,
    metalness: 0.75,
    roughness: 0.06,
  }));
