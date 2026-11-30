import { colour } from "../palette.ts";
import { optionPlaces, optionRadius, type Ring } from "../rings.ts";
import type { Ctx } from "./shapes.ts";

// A ring of choices, drawn on the focal layer at full resolution: a faint circle, a disc for each option with its word, the chosen one
// (from the keys) lit gold, and the ring's title above.
export function paintRing(ctx: Ctx, ring: Ring, chosen: number): void {
  ctx.strokeStyle = "rgba(243, 233, 210, 0.35)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(ring.x, ring.y, 170, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  optionPlaces(ring).forEach((place, index) => {
    const lit = index === chosen;
    ctx.fillStyle = lit ? colour.gold : "rgba(20, 16, 31, 0.85)";
    ctx.beginPath();
    ctx.arc(place.x, place.y, optionRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = colour.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = lit ? colour.ink : colour.parchment;
    ctx.font = "600 21px Georgia, 'Times New Roman', serif";
    ctx.fillText(ring.options[index]?.label ?? "", place.x, place.y);
  });
  ctx.fillStyle = colour.parchment;
  ctx.font = "italic 26px Georgia, 'Times New Roman', serif";
  ctx.fillText(ring.title, ring.x, ring.y - 170 - optionRadius - 22);
}
