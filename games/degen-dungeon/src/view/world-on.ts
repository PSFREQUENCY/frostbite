import { createStage } from "./stage.ts";
import { createWorldView, type WorldView } from "./world-view.ts";

// The world on a page's canvas, or null where the browser has no WebGL 2 (the canvas is then hidden and the flat map is the game).
export function worldOn(canvas: HTMLCanvasElement): WorldView | null {
  const stage = createStage(canvas);
  canvas.hidden = stage === null;
  return stage === null ? null : createWorldView(stage);
}
