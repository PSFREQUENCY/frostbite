import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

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
