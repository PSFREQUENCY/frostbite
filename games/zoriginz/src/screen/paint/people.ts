import { roleTitle } from "../../agents/lexicon.ts";
import type { Role } from "../../rules/types.ts";
import { colour } from "../palette.ts";
import type { Figure, SceneModel } from "../scene.ts";
import { glow, label, type Ctx } from "./shapes.ts";

// People as cloaked silhouettes, each with the tool of their trade, breathing a little. Mood shows in the body: the afraid hunch, the
// hostile wear red, the warm catch the light. The wanderer stands in front in their house's ember cloak, with a lantern if they carry one.
function tool(
  ctx: Ctx,
  role: Role,
  x: number,
  top: number,
  height: number,
): void {
  ctx.lineWidth = 5;
  ctx.strokeStyle = colour.ink;
  ctx.fillStyle = colour.ink;
  switch (role) {
    case "guard":
    case "bandit":
      ctx.beginPath();
      ctx.moveTo(x + 26, top + height);
      ctx.lineTo(x + 26, top - 30);
      ctx.stroke();
      ctx.fillRect(x + 20, top - 42, 12, 16);
      return;
    case "smith":
    case "builder":
      ctx.fillRect(x + 18, top + height * 0.35, 8, 40);
      ctx.fillRect(x + 10, top + height * 0.35, 24, 12);
      return;
    case "elder":
    case "farmer":
      ctx.beginPath();
      ctx.moveTo(x - 26, top + height);
      ctx.lineTo(x - 30, top - 14);
      ctx.stroke();
      return;
    case "miller":
    case "baker":
    case "merchant":
      ctx.beginPath();
      ctx.ellipse(x - 22, top + height * 0.4, 16, 22, 0.3, 0, Math.PI * 2);
      ctx.fill();
      return;
    case "keeper":
      glow(ctx, x + 24, top + height * 0.5, 34, colour.gold, 0.9);
      return;
    default:
      return;
  }
}

export function figure(ctx: Ctx, person: Figure, time: number): void {
  const height = person.child ? 70 : 118;
  const hunch = person.mood === "afraid" ? 10 : 0;
  const breath = Math.sin(time * 1.6 + person.id) * 2;
  const top = person.y - height + hunch + breath;
  if (person.selected) {
    ctx.fillStyle = "rgba(242, 193, 78, 0.35)";
    ctx.beginPath();
    ctx.ellipse(person.x, person.y + 6, 44, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (person.mood === "warm")
    glow(ctx, person.x, top + 30, 60, colour.gold, 0.25);
  ctx.fillStyle = colour.ink;
  ctx.beginPath();
  ctx.moveTo(person.x - 24, person.y);
  ctx.quadraticCurveTo(person.x - 20, top + 30, person.x, top + 22);
  ctx.quadraticCurveTo(person.x + 20, top + 30, person.x + 24, person.y);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(
    person.x + hunch * 0.6,
    top + 12,
    person.child ? 11 : 15,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  if (person.mood === "hostile" || person.leader) {
    ctx.fillStyle = colour.danger;
    ctx.fillRect(person.x - 16, top + 26, 32, 7);
  }
  tool(ctx, person.role, person.x, top, height);
  if (person.selected)
    label(
      ctx,
      `${person.name}, ${roleTitle[person.role]}`,
      person.x,
      top - 40,
      colour.gold,
    );
}

export function paintPeople(
  ctx: Ctx,
  model: SceneModel,
  time: number,
  lantern: boolean,
): void {
  for (const person of model.people) figure(ctx, person, time);
  const { x, y } = model.wanderer;
  const sway = Math.sin(time * 1.3) * 3;
  ctx.fillStyle = "#7a2f1f";
  ctx.beginPath();
  ctx.moveTo(x - 30, y);
  ctx.quadraticCurveTo(x - 28 + sway, y - 100, x, y - 118);
  ctx.quadraticCurveTo(x + 28 + sway, y - 100, x + 30, y);
  ctx.fill();
  ctx.fillStyle = colour.ink;
  ctx.beginPath();
  ctx.arc(x, y - 130, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = colour.ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 36, y);
  ctx.lineTo(x + 40, y - 160);
  ctx.stroke();
  if (lantern) glow(ctx, x + 40, y - 168, 46, "#9ff5ff", 0.95);
}
