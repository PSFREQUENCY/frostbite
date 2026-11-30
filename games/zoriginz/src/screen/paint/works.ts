import { workTitle } from "../../agents/lexicon.ts";
import { works } from "../../rules/types.ts";
import { colour } from "../palette.ts";
import { groundY, type Building, type SceneModel } from "../scene.ts";
import { glow, label, scatter, type Ctx } from "./shapes.ts";

// A settlement's six works as bold silhouettes on the ground line: the mill with its turning sails, the granary, the forge with its fire,
// the market's awnings, the shrine's lantern and the watchtower's flag. They grow with their level; a work below what it was raised to is a
// broken shape under smoke. A thriving place hangs banners and lights its windows; a troubled one is dark, with crows overhead.
function roofed(
  ctx: Ctx,
  x: number,
  width: number,
  height: number,
  peak: number,
): void {
  const base = groundY;
  ctx.fillRect(x - width / 2, base - height, width, height);
  ctx.beginPath();
  ctx.moveTo(x - width / 2 - 10, base - height);
  ctx.lineTo(x, base - height - peak);
  ctx.lineTo(x + width / 2 + 10, base - height);
  ctx.fill();
}

function shape(
  ctx: Ctx,
  building: Building,
  scale: number,
  time: number,
): void {
  const { x } = building;
  const base = groundY;
  switch (works[building.index]) {
    case "mill": {
      ctx.beginPath();
      ctx.moveTo(x - 46 * scale, base);
      ctx.lineTo(x - 26 * scale, base - 170 * scale);
      ctx.lineTo(x + 26 * scale, base - 170 * scale);
      ctx.lineTo(x + 46 * scale, base);
      ctx.fill();
      const hub = base - 160 * scale;
      for (let blade = 0; blade < 4; blade += 1) {
        const turn = time * 0.6 + (blade * Math.PI) / 2;
        ctx.save();
        ctx.translate(x, hub);
        ctx.rotate(turn);
        ctx.fillRect(-7, 0, 14, 130 * scale);
        ctx.restore();
      }
      return;
    }
    case "granary":
      roofed(ctx, x, 150 * scale, 90 * scale, 60 * scale);
      ctx.fillRect(x + 40 * scale, base - 190 * scale, 18, 60 * scale);
      return;
    case "forge":
      roofed(ctx, x, 140 * scale, 70 * scale, 30 * scale);
      ctx.fillRect(x - 60 * scale, base - 170 * scale, 30, 110 * scale);
      glow(ctx, x + 10, base - 25, 50, colour.ember, 0.8);
      return;
    case "market":
      ctx.fillRect(x - 85 * scale, base - 60 * scale, 170 * scale, 60 * scale);
      for (let stall = -1; stall <= 1; stall += 1) {
        ctx.fillStyle = stall === 0 ? "#b8503a" : "#d9b45a";
        ctx.fillRect(
          x + stall * 58 * scale - 26 * scale,
          base - 98 * scale,
          52 * scale,
          22 * scale,
        );
      }
      ctx.fillStyle = colour.ink;
      return;
    case "shrine":
      roofed(ctx, x, 80 * scale, 100 * scale, 90 * scale);
      glow(ctx, x, base - 120 * scale, 40, colour.gold, 0.7);
      return;
    default:
      ctx.fillRect(x - 28 * scale, base - 230 * scale, 56 * scale, 230 * scale);
      ctx.fillRect(x - 40 * scale, base - 250 * scale, 80 * scale, 26 * scale);
      ctx.fillStyle = colour.danger;
      ctx.fillRect(
        x + 4,
        base - 300 * scale,
        44 * scale + Math.sin(time * 3) * 6,
        18,
      );
      ctx.fillStyle = colour.ink;
  }
}

function ruin(ctx: Ctx, building: Building, time: number): void {
  const { x } = building;
  ctx.fillStyle = colour.inkSoft;
  ctx.beginPath();
  ctx.moveTo(x - 80, groundY);
  for (let step = 0; step <= 8; step += 1)
    ctx.lineTo(
      x - 80 + step * 20,
      groundY - 20 - scatter(step, building.index) * 60,
    );
  ctx.lineTo(x + 80, groundY);
  ctx.fill();
  for (let puff = 0; puff < 6; puff += 1) {
    const rise = (time * 18 + puff * 40) % 240;
    ctx.fillStyle = `rgba(110, 104, 112, ${String(0.5 - rise / 600)})`;
    ctx.beginPath();
    ctx.arc(
      x + Math.sin(time + puff) * 14,
      groundY - 60 - rise,
      18 + rise * 0.12,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function life(
  ctx: Ctx,
  model: SceneModel,
  building: Building,
  time: number,
): void {
  if (model.prosperity >= 70) {
    ctx.fillStyle = colour.gold;
    ctx.fillRect(building.x - 30, groundY - 60, 10, 14);
    ctx.fillRect(building.x + 18, groundY - 60, 10, 14);
    ctx.fillStyle = "#3d6db0";
    ctx.fillRect(
      building.x - 4,
      groundY - 140,
      8,
      40 + Math.sin(time * 2 + building.x) * 4,
    );
  } else if (model.troubled) {
    ctx.strokeStyle = colour.ink;
    ctx.lineWidth = 3;
    for (let crow = 0; crow < 3; crow += 1) {
      const turn = time * 0.8 + crow * 2.1;
      const cx = building.x + Math.cos(turn) * 70;
      const cy = groundY - 260 + Math.sin(turn) * 24;
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy - 4);
      ctx.lineTo(cx, cy + 2);
      ctx.lineTo(cx + 10, cy - 4);
      ctx.stroke();
    }
  }
}

export function paintBuildings(
  ctx: Ctx,
  model: SceneModel,
  time: number,
): void {
  for (const building of model.buildings) {
    if (building.selected)
      glow(ctx, building.x, groundY - 100, 180, colour.gold, 0.45);
    if (building.level < building.built || building.level === 0)
      ruin(ctx, building, time);
    if (building.level > 0) {
      ctx.fillStyle = colour.ink;
      shape(ctx, building, 0.75 + building.level * 0.15, time);
      life(ctx, model, building, time);
    }
    if (building.selected) {
      const name = workTitle[works[building.index] ?? "mill"];
      label(
        ctx,
        `The ${name}${building.level < building.built ? " (in ruins)" : ""}`,
        building.x,
        groundY - 330,
        colour.gold,
      );
    }
  }
}
