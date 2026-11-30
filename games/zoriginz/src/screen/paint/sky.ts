import { archonLight, colour, landTone } from "../palette.ts";
import { horizonY, type SceneModel } from "../scene.ts";
import { cloud, glow, ridge, type Ctx } from "./shapes.ts";

// The two back layers. The sky: the season's light, a low sun, drifting clouds. The far layer: two distant ranges and, on the horizon at
// their true bearings, the Three Archon Peaks, towering through the cloud line with their crowns lit in their Archon's colour. Both are
// painted small and dissolved deep by the focal shader, so they read as watercolour washes behind the crisp foreground.
const sunHeight = [300, 230, 330, 380] as const;

export function paintSky(ctx: Ctx, model: SceneModel, time: number): void {
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 60);
  sky.addColorStop(0, model.sky.top);
  sky.addColorStop(1, model.sky.bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1600, 900);
  if (model.mode !== "summit") {
    const y = sunHeight[model.season] ?? 300;
    glow(ctx, 1180, y, 260, model.troubled ? "#c9a28c" : "#fff1c9", 0.65);
    ctx.fillStyle = model.troubled ? "#d8b7a2" : "#fff6dc";
    ctx.beginPath();
    ctx.arc(1180, y, 46, 0, Math.PI * 2);
    ctx.fill();
  }
  const veil = model.troubled
    ? "rgba(90, 80, 88, 0.55)"
    : "rgba(255, 255, 255, 0.5)";
  for (let index = 0; index < 5; index += 1) {
    const x =
      ((((index * 397 + time * (8 + index * 3)) % 2000) + 2000) % 2000) - 200;
    cloud(ctx, x, 90 + index * 52, 260 + index * 40, veil);
  }
}

function archonPeak(ctx: Ctx, x: number, height: number, peak: number): void {
  const top = horizonY - height;
  const half = height * 0.42;
  ctx.fillStyle = "#2b2838";
  ctx.beginPath();
  ctx.moveTo(x - half * 1.4, horizonY + 10);
  ctx.lineTo(x - half * 0.5, top + height * 0.42);
  ctx.lineTo(x - half * 0.22, top + height * 0.3);
  ctx.lineTo(x - half * 0.08, top + height * 0.08);
  ctx.lineTo(x, top);
  ctx.lineTo(x + half * 0.14, top + height * 0.12);
  ctx.lineTo(x + half * 0.35, top + height * 0.36);
  ctx.lineTo(x + half * 0.6, top + height * 0.5);
  ctx.lineTo(x + half * 1.4, horizonY + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colour.parchment;
  ctx.beginPath();
  ctx.moveTo(x - half * 0.14, top + height * 0.12);
  ctx.lineTo(x, top);
  ctx.lineTo(x + half * 0.16, top + height * 0.14);
  ctx.lineTo(x + half * 0.02, top + height * 0.2);
  ctx.closePath();
  ctx.fill();
  const light = archonLight[peak]?.mist ?? colour.silver;
  glow(ctx, x, top + 8, 70, light, 0.9);
  ctx.fillStyle = "rgba(240, 236, 230, 0.55)";
  ctx.fillRect(x - half * 1.6, top + height * 0.55, half * 3.2, height * 0.05);
}

export function paintFar(ctx: Ctx, model: SceneModel): void {
  ctx.clearRect(0, 0, 1600, 900);
  const [, distant] = landTone[model.terrain] ?? ["#556", "#889"];
  ridge(ctx, horizonY - 40, 70, 3.1, model.sky.mist);
  for (const mark of model.peaks)
    archonPeak(ctx, mark.x, mark.height, mark.peak);
  ridge(ctx, horizonY + 5, 38, 7.7, distant);
}
