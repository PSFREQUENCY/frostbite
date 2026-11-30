import type { Compositor, Frame, LayerSet } from "./compositor.ts";
import { fadeRadius, focusRadius, layerSpecs } from "./math.ts";

// The focal dissolve without a GPU, on a 2D canvas. The far layers are already painted small, so drawing them up to the screen's size softens
// them; the focal and front layers are drawn sharp, then a copy shrunk to an eighth and grown back (a cheap, even blur) is laid over them
// through a radial mask: clear at the focal point, solid past the fade radius. A wash of the mist at the edges and the aura's colour finish
// it. It is the same picture as the shader's, coarser, and it runs anywhere a canvas does.
export interface Scratch {
  readonly canvas: HTMLCanvasElement;
  readonly context: CanvasRenderingContext2D;
}

const rgb = (mist: Frame["mist"], alpha: number): string =>
  `rgba(${mist.map((channel) => Math.round(channel * 255)).join(", ")}, ${String(alpha)})`;

const fadeOf = (name: string): number =>
  layerSpecs.find((layer) => layer.name === name)?.alphaFade ?? 0;

export function createCanvasCompositor(
  screen: CanvasRenderingContext2D,
  scratch: (width: number, height: number) => Scratch | null,
): Compositor {
  function softened(
    layer: LayerSet["focal"],
    width: number,
    height: number,
    frame: Frame,
  ): HTMLCanvasElement | null {
    const small = scratch(
      Math.max(8, Math.round(width / 8)),
      Math.max(8, Math.round(height / 8)),
    );
    const full = scratch(width, height);
    if (small === null || full === null) return null;
    small.context.imageSmoothingEnabled = true;
    small.context.drawImage(
      layer,
      0,
      0,
      small.canvas.width,
      small.canvas.height,
    );
    full.context.globalCompositeOperation = "source-over";
    full.context.clearRect(0, 0, width, height);
    full.context.imageSmoothingEnabled = true;
    full.context.drawImage(small.canvas, 0, 0, width, height);
    const x = frame.focus.x * width;
    const y = frame.focus.y * height;
    const mask = full.context.createRadialGradient(
      x,
      y,
      focusRadius * height,
      x,
      y,
      fadeRadius * height,
    );
    mask.addColorStop(0, "rgba(0, 0, 0, 0)");
    mask.addColorStop(1, "rgba(0, 0, 0, 1)");
    full.context.globalCompositeOperation = "destination-in";
    full.context.fillStyle = mask;
    full.context.fillRect(0, 0, width, height);
    full.context.globalCompositeOperation = "source-over";
    return full.canvas;
  }

  return {
    draw(layers, frame) {
      const { height, width } = screen.canvas;
      screen.save();
      screen.globalCompositeOperation = "source-over";
      screen.imageSmoothingEnabled = true;
      screen.globalAlpha = 1;
      screen.drawImage(layers.sky, 0, 0, width, height);
      screen.globalAlpha = 1 - fadeOf("far") * 0.6;
      screen.drawImage(layers.far, 0, 0, width, height);
      screen.globalAlpha = 1 - fadeOf("mid") * 0.4;
      screen.drawImage(layers.mid, 0, 0, width, height);
      screen.globalAlpha = 1;
      screen.drawImage(layers.focal, 0, 0, width, height);
      const soft = softened(layers.focal, width, height, frame);
      if (soft !== null) screen.drawImage(soft, 0, 0, width, height);
      screen.globalAlpha = 1 - fadeOf("front") * 0.5;
      screen.drawImage(layers.front, 0, 0, width, height);
      screen.globalAlpha = 1;
      const edge = screen.createRadialGradient(
        width / 2,
        height / 2,
        height * 0.45,
        width / 2,
        height / 2,
        height * 0.95,
      );
      edge.addColorStop(0, rgb(frame.mist, 0));
      edge.addColorStop(1, rgb(frame.mist, 0.55));
      screen.fillStyle = edge;
      screen.fillRect(0, 0, width, height);
      if (frame.aura > 0) {
        screen.globalCompositeOperation =
          frame.aura === 1 ? "saturation" : "overlay";
        screen.globalAlpha =
          frame.auraStrength * (frame.aura === 1 ? 0.8 : 0.35);
        screen.fillStyle = frame.aura === 1 ? "#808080" : rgb(frame.mist, 1);
        screen.fillRect(0, 0, width, height);
      }
      screen.restore();
    },
    kind: "canvas",
  };
}
