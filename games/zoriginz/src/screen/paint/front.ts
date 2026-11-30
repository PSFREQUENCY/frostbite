import { colour } from "../palette.ts";
import type { SceneModel, Weather } from "../scene.ts";
import { scatter, type Ctx } from "./shapes.ts";

// The front layer: grass and stones that frame the picture at its foot, and the weather drifting across the whole frame (rain, snow, ash,
// embers, spores or a mountain storm). The focal shader keeps it crisp near the eye and dissolves it toward the edges, like breath on glass.
const particles: Readonly<
  Record<
    Weather,
    {
      readonly count: number;
      readonly fill: string;
      readonly fall: number;
      readonly drift: number;
    }
  >
> = {
  ash: { count: 70, drift: 14, fall: 40, fill: "rgba(120, 112, 118, 0.8)" },
  clear: { count: 0, drift: 0, fall: 0, fill: "" },
  embers: { count: 80, drift: 20, fall: -70, fill: colour.ember },
  mist: { count: 0, drift: 0, fall: 0, fill: "" },
  rain: { count: 120, drift: -60, fall: 620, fill: "rgba(200, 220, 240, 0.6)" },
  snow: { count: 110, drift: 18, fall: 70, fill: "rgba(250, 250, 255, 0.9)" },
  spores: { count: 70, drift: 10, fall: -24, fill: colour.jade },
  storm: {
    count: 160,
    drift: -260,
    fall: 380,
    fill: "rgba(240, 244, 250, 0.85)",
  },
};

export function paintFront(
  ctx: Ctx,
  model: SceneModel,
  time: number,
  motion: boolean,
): void {
  ctx.clearRect(0, 0, 1600, 900);
  if (model.mode === "settlement" || model.mode === "wild") {
    ctx.fillStyle = colour.ink;
    for (let blade = 0; blade < 90; blade += 1) {
      const x = scatter(blade, 1) * 1600;
      const height = 30 + scatter(blade, 2) * 60;
      const lean = motion ? Math.sin(time * 1.4 + blade) * 6 : 0;
      ctx.beginPath();
      ctx.moveTo(x - 4, 900);
      ctx.quadraticCurveTo(
        x + lean,
        900 - height * 0.6,
        x + lean * 2,
        900 - height,
      );
      ctx.lineTo(x + 4, 900);
      ctx.fill();
    }
  }
  if (model.weather === "mist") {
    ctx.fillStyle = "rgba(230, 230, 236, 0.18)";
    ctx.fillRect(0, 0, 1600, 900);
  }
  const rain = particles[model.weather];
  const t = motion ? time : 0;
  ctx.fillStyle = rain.fill;
  ctx.strokeStyle = rain.fill;
  ctx.lineWidth = 2;
  for (let index = 0; index < rain.count; index += 1) {
    const x =
      (((scatter(index, 3) * 1600 + t * rain.drift) % 1600) + 1600) % 1600;
    const y = (((scatter(index, 4) * 900 + t * rain.fall) % 900) + 900) % 900;
    if (model.weather === "rain" || model.weather === "storm") {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + rain.drift * 0.04, y + 22);
      ctx.stroke();
    } else ctx.fillRect(x, y, 4, 4);
  }
}
