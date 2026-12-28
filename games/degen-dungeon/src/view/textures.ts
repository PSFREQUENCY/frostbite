import {
  CanvasTexture,
  DataTexture,
  NearestFilter,
  RedFormat,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from "three";

// Pictures painted in code for the city's surfaces: the fronts of the little shops, posters and flyers, and the streets with their kerbs
// and crossings (the walls are `facades.ts`). Each is a canvas made once; where the page has no
// canvas (the tests, a browser without one) there is no picture and the surfaces keep their plain colours. Every word is an original gag.
type Paint = (context: CanvasRenderingContext2D) => void;

export function canvasOf(
  width: number,
  height: number,
  paint: Paint,
): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (context === null) return null;
  paint(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

// Three bands of light and shade, so every surface reads as a cartoon.
export const toonSteps: Texture = (() => {
  const steps = new DataTexture(
    new Uint8Array([125, 180, 228, 255]),
    4,
    1,
    RedFormat,
  );
  steps.minFilter = NearestFilter;
  steps.magFilter = NearestFilter;
  steps.needsUpdate = true;
  return steps;
})();

// The little shops' fronts: eight to an atlas (four across, two down), each a sign over a display window, a door and an awning.
export const shopNames = [
  "LUCKY DELI",
  "MOON NAILS",
  "PHONE FIX",
  "TACO SHACK",
  "KICKS 4 U",
  "FLOWERS",
  "RECORDS",
  "BAKERY",
] as const;
const awnings = [
  "#ff5d5d",
  "#5beac6",
  "#ffd166",
  "#6aa8ff",
  "#ff9ecf",
  "#7be36b",
  "#c9b6ff",
  "#ff8a5b",
] as const;
const front = { height: 160, width: 256 };

export function shopfronts(night: boolean): CanvasTexture | null {
  return canvasOf(front.width * 4, front.height * 2, (context) => {
    shopNames.forEach((name, index) => {
      const x = (index % 4) * front.width;
      const y = Math.floor(index / 4) * front.height;
      const ink = awnings[index] ?? "#ffffff";
      context.fillStyle = night ? "#000000" : "#3a3346";
      context.fillRect(x, y, front.width, front.height);
      context.fillStyle = night ? "#ffe9b0" : "#2c4f7a";
      context.fillRect(x + 16, y + 62, 150, 82);
      context.fillStyle = night ? "#fff6d6" : "#9fd8ff";
      context.fillRect(x + 186, y + 58, 54, 102);
      if (!night) {
        for (let item = 0; item < 5; item += 1) {
          context.fillStyle = awnings[(index + item) % awnings.length] ?? ink;
          context.fillRect(
            x + 24 + item * 28,
            y + 110 - (item % 2) * 14,
            20,
            30 + (item % 2) * 14,
          );
        }
        for (let stripe = 0; stripe < 8; stripe += 1) {
          context.fillStyle = stripe % 2 === 0 ? ink : "#f4f8ff";
          context.fillRect(x + stripe * 32, y + 40, 32, 18);
        }
      }
      context.fillStyle = night ? ink : "#11131c";
      context.fillRect(x + 8, y + 6, front.width - 16, 30);
      context.fillStyle = night ? "#ffffff" : ink;
      context.font = "bold 22px sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(name, x + front.width / 2, y + 22, front.width - 24);
    });
  });
}
