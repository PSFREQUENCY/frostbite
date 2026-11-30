import { archonLight, colour } from "../palette.ts";
import { slopeOf, type SceneModel } from "../scene.ts";
import { glow, scatter, type Ctx } from "./shapes.ts";

// The climb: a slope that steepens and whitens band by band, in the peak's own stone (black glass, charred rock, or moss over mirror
// pools), the wanderer roped to it, and, higher up, the glint of gear an earlier wanderer left frozen in the ice.
const stone = ["#1d1b26", "#3a2722", "#21352f"] as const;

export function paintMountain(ctx: Ctx, model: SceneModel, time: number): void {
  const peak = Math.max(0, model.peak);
  const steep = slopeOf(model.band);
  const accent = archonLight[peak]?.mist ?? colour.silver;
  ctx.fillStyle = stone[peak] ?? stone[0];
  ctx.beginPath();
  ctx.moveTo(0, 900);
  ctx.lineTo(0, 760);
  for (let x = 0; x <= 1600; x += 40)
    ctx.lineTo(x, 760 - x * steep - scatter(x, model.band) * 30);
  ctx.lineTo(1600, 900);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(236, 240, 246, ${String(0.12 + model.band * 0.12)})`;
  for (let patch = 0; patch < 12; patch += 1) {
    const x = scatter(patch, 5 + model.band) * 1600;
    ctx.beginPath();
    ctx.ellipse(x, 740 - x * steep, 60, 12, -Math.atan(steep), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let crack = 0; crack < 6; crack += 1) {
    const x = 200 + crack * 230;
    glow(
      ctx,
      x,
      760 - x * steep,
      40,
      accent,
      0.25 + Math.sin(time * 2 + crack) * 0.1,
    );
  }
  const climberX = model.wanderer.x;
  const climberY = model.wanderer.y;
  ctx.strokeStyle = colour.parchment;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(climberX, climberY - 90);
  ctx.lineTo(1100, 760 - 1100 * steep - 120);
  ctx.stroke();
  ctx.fillStyle = "#7a2f1f";
  ctx.beginPath();
  ctx.ellipse(climberX, climberY - 50, 22, 50, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colour.ink;
  ctx.beginPath();
  ctx.arc(climberX + 12, climberY - 108, 15, 0, Math.PI * 2);
  ctx.fill();
  for (let relic = 0; relic < model.relics; relic += 1) {
    const x = 1200 + relic * 90;
    glow(
      ctx,
      x,
      760 - x * steep - 60,
      30 + Math.sin(time * 4 + relic) * 8,
      colour.gold,
      0.9,
    );
  }
}
