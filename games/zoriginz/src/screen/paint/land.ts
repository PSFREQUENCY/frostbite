import type { Terrain } from "../../rules/chunks.ts";
import { colour, landTone } from "../palette.ts";
import { groundY, horizonY, type SceneModel } from "../scene.ts";
import { ridge, scatter, type Ctx } from "./shapes.ts";

// The land. The mid layer is the world streaming toward the wanderer along their heading: the next three chunks ahead, each further one
// higher and smaller, drawn from the same pure function the rules use for terrain (so the hills you see are the hills you will walk), with
// smoke over any settlement ahead. The ground is the chunk the wanderer stands in, at the front of the focal layer.
function trees(
  ctx: Ctx,
  base: number,
  size: number,
  seed: number,
  fill: string,
): void {
  ctx.fillStyle = fill;
  for (let index = 0; index < 26; index += 1) {
    const x = scatter(index, seed) * 1600;
    const height = size * (0.6 + scatter(index, seed + 1) * 0.6);
    ctx.beginPath();
    ctx.moveTo(x - height * 0.28, base + 4);
    ctx.lineTo(x, base - height);
    ctx.lineTo(x + height * 0.28, base + 4);
    ctx.fill();
  }
}

function rocks(
  ctx: Ctx,
  base: number,
  size: number,
  seed: number,
  fill: string,
): void {
  ctx.fillStyle = fill;
  for (let index = 0; index < 14; index += 1) {
    const x = scatter(index, seed) * 1600;
    const height = size * (0.5 + scatter(index, seed + 2));
    ctx.beginPath();
    ctx.moveTo(x - height * 0.7, base + 4);
    ctx.lineTo(x - height * 0.2, base - height);
    ctx.lineTo(x + height * 0.15, base - height * 0.7);
    ctx.lineTo(x + height * 0.6, base + 4);
    ctx.fill();
  }
}

function reeds(
  ctx: Ctx,
  base: number,
  size: number,
  seed: number,
  stroke: string,
): void {
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  for (let index = 0; index < 60; index += 1) {
    const x = scatter(index, seed) * 1600;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x + 4, base - size * (0.4 + scatter(index, seed + 3) * 0.6));
    ctx.stroke();
  }
}

function hamlet(ctx: Ctx, x: number, base: number, size: number): void {
  ctx.fillStyle = colour.inkSoft;
  for (let index = 0; index < 4; index += 1) {
    const left = x + index * size * 0.9 - size * 1.6;
    ctx.fillRect(left, base - size * 0.55, size * 0.7, size * 0.55);
    ctx.beginPath();
    ctx.moveTo(left - size * 0.08, base - size * 0.55);
    ctx.lineTo(left + size * 0.35, base - size * 0.95);
    ctx.lineTo(left + size * 0.78, base - size * 0.55);
    ctx.fill();
  }
  ctx.fillStyle = "rgba(220, 214, 208, 0.45)";
  for (let puff = 0; puff < 5; puff += 1) {
    ctx.beginPath();
    ctx.arc(
      x + puff * 9,
      base - size * (1.2 + puff * 0.35),
      size * (0.12 + puff * 0.05),
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

export function terrainBand(
  ctx: Ctx,
  terrain: Terrain,
  base: number,
  size: number,
  seed: number,
  tone: string,
): void {
  ridge(ctx, base, size * 0.5, seed, tone);
  if (terrain === "forest") trees(ctx, base + size * 0.2, size, seed, tone);
  else if (terrain === "crags" || terrain === "hills")
    rocks(
      ctx,
      base + size * 0.2,
      size * (terrain === "crags" ? 1.1 : 0.6),
      seed,
      tone,
    );
  else if (terrain === "marsh")
    reeds(ctx, base + size * 0.2, size * 0.5, seed, tone);
}

export function paintMid(ctx: Ctx, model: SceneModel): void {
  ctx.clearRect(0, 0, 1600, 900);
  [...model.ahead].reverse().forEach((chunk, back) => {
    const far = model.ahead.length - back;
    const base = horizonY + 140 - far * 38;
    const size = 70 - far * 14;
    const [near, distant] = landTone[chunk.terrain] ?? ["#556", "#889"];
    terrainBand(
      ctx,
      chunk.terrain,
      base,
      size,
      far * 4.3,
      far === 1 ? near : distant,
    );
    if (chunk.settlement) hamlet(ctx, 500 + far * 260, base, size);
  });
}

// The ground the wanderer stands on: the land's own tone, a worn path across it, and scattered stones.
export function paintGround(ctx: Ctx, model: SceneModel): void {
  const [near] = landTone[model.terrain] ?? ["#556", "#889"];
  const ground = ctx.createLinearGradient(0, groundY - 60, 0, 900);
  ground.addColorStop(0, near);
  ground.addColorStop(1, colour.ink);
  ridge(ctx, groundY - 30, 26, 11.3, ground);
  ctx.fillStyle = "rgba(240, 226, 196, 0.16)";
  ctx.beginPath();
  ctx.moveTo(0, groundY + 70);
  ctx.bezierCurveTo(500, groundY + 30, 1100, groundY + 110, 1600, groundY + 50);
  ctx.lineTo(1600, groundY + 90);
  ctx.bezierCurveTo(1100, groundY + 150, 500, groundY + 70, 0, groundY + 110);
  ctx.fill();
}
