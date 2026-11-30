// Small drawing pieces the painters share: a ridge line made of layered waves, a soft cloud, a glow and a label. Everything is drawn in the
// stage's units (1600 by 900); the layer's canvas is already scaled to its own pixels.
export type Ctx = CanvasRenderingContext2D;

// A smooth, ragged line: a few sine waves of different lengths, the same for the same seed.
export function waveAt(x: number, seed: number, amplitude: number): number {
  return (
    Math.sin(x * 0.0061 + seed) * amplitude * 0.55 +
    Math.sin(x * 0.0173 + seed * 2.3) * amplitude * 0.3 +
    Math.sin(x * 0.0419 + seed * 5.1) * amplitude * 0.15
  );
}

// Fills the land under a ridge from `left` to `right`, with its crest about `base` and as high as `amplitude`.
export function ridge(
  ctx: Ctx,
  base: number,
  amplitude: number,
  seed: number,
  fill: string | CanvasGradient,
  left = 0,
  right = 1600,
): void {
  ctx.beginPath();
  ctx.moveTo(left, 900);
  for (let x = left; x <= right; x += 16)
    ctx.lineTo(x, base - Math.abs(waveAt(x, seed, amplitude)));
  ctx.lineTo(right, 900);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function glow(
  ctx: Ctx,
  x: number,
  y: number,
  radius: number,
  colour: string,
  strength: number,
): void {
  const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, colour);
  light.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.globalAlpha = Math.max(0, Math.min(1, strength));
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  ctx.globalAlpha = 1;
}

export function cloud(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  colour: string,
): void {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, width * 0.5, width * 0.13, 0, 0, Math.PI * 2);
  ctx.ellipse(
    x - width * 0.18,
    y - width * 0.07,
    width * 0.2,
    width * 0.1,
    0,
    0,
    Math.PI * 2,
  );
  ctx.ellipse(
    x + width * 0.14,
    y - width * 0.09,
    width * 0.24,
    width * 0.12,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

// A name over a figure: dark plate, parchment letters, crisp at the focal layer's full resolution.
export function label(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  colour: string,
): void {
  ctx.font = "600 22px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const width = ctx.measureText(text).width + 24;
  ctx.fillStyle = "rgba(20, 16, 31, 0.78)";
  ctx.fillRect(x - width / 2, y - 17, width, 34);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y + 1);
}

// A pseudo-random fraction from a whole number, for scattering things the same way every frame.
export const scatter = (index: number, salt: number): number => {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43_758.5453;
  return value - Math.floor(value);
};
