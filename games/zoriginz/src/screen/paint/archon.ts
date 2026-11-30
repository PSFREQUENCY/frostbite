import { stanceTitle } from "../../agents/lexicon.ts";
import { archonLight, colour } from "../palette.ts";
import { glow, scatter, type Ctx } from "./shapes.ts";

// The Archon Renderer. A towering, genderless figure, far taller than a person, with an elongated featureless head split by a line of
// light. Its tattered cloak is fourteen strands woven of starlight and ash, each a chain of points moved by Verlet integration in a wind
// that never stops, frayed and thinning to nothing at the ends. Glyphs orbit its brow and hands, pulsing when the wanderer answers. Each
// summit adds its own aura: obsidian shards and chime-rings, embers and broken sun-rings, or spores over a mirror pool.
export interface ClothPoint {
  px: number;
  py: number;
  x: number;
  y: number;
}
export type Cloth = ClothPoint[][];

const strands = 16;
const links = 11;
const linkLength = 36;

export function createCloth(): Cloth {
  return Array.from({ length: strands }, (_, strand) => {
    const x = 690 + (strand * 220) / (strands - 1);
    const top = 292 + Math.abs(x - 800) * 0.3;
    return Array.from({ length: links }, (__, link) => ({
      px: x,
      py: top + link * linkLength,
      x,
      y: top + link * linkLength,
    }));
  });
}

// Moves the cloak by `dt` seconds of wind; the first point of each strand stays fixed to the shoulders.
export function stepCloth(cloth: Cloth, dt: number, time: number): void {
  const step = Math.min(dt, 1 / 30);
  for (const [strand, points] of cloth.entries()) {
    for (const [index, point] of points.entries()) {
      if (index === 0) continue;
      const wind =
        Math.sin(time * 1.3 + strand * 0.7 + index * 0.4) * 900 + 420;
      const vx = (point.x - point.px) * 0.985;
      const vy = (point.y - point.py) * 0.985;
      point.px = point.x;
      point.py = point.y;
      point.x += vx + wind * step * step;
      point.y += vy + 1800 * step * step;
    }
    for (let pass = 0; pass < 3; pass += 1)
      for (let index = 1; index < points.length; index += 1) {
        const a = points[index - 1];
        const b = points[index];
        if (a === undefined || b === undefined) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const reach = Math.max(0.001, Math.hypot(dx, dy));
        const pull = (reach - linkLength) / reach;
        b.x -= dx * pull;
        b.y -= dy * pull;
      }
  }
}

// Each strand is a ribbon that narrows to a frayed thread, ink near the shoulders and the Archon's light at the torn ends, flecked with stars.
function cloak(ctx: Ctx, cloth: Cloth, accent: string): void {
  for (const [strand, points] of cloth.entries()) {
    const kept = points.slice(
      0,
      points.length - (scatter(strand, 9) < 0.3 ? 2 : 0),
    );
    const first = kept[0];
    const last = kept[kept.length - 1];
    if (first === undefined || last === undefined) continue;
    const edges = kept.map((point, index) => {
      const next = kept[Math.min(index + 1, kept.length - 1)] ?? point;
      const back = kept[Math.max(index - 1, 0)] ?? point;
      const dx = next.x - back.x;
      const dy = next.y - back.y;
      const reach = Math.max(0.001, Math.hypot(dx, dy));
      const half = 2 + 15 * (1 - index / links);
      return {
        lx: point.x - (dy / reach) * half,
        ly: point.y + (dx / reach) * half,
        rx: point.x + (dy / reach) * half,
        ry: point.y - (dx / reach) * half,
      };
    });
    const fade = ctx.createLinearGradient(first.x, first.y, last.x, last.y);
    fade.addColorStop(0, colour.ink);
    fade.addColorStop(0.65, colour.inkSoft);
    fade.addColorStop(1, accent);
    ctx.fillStyle = fade;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    for (const edge of edges) ctx.lineTo(edge.lx, edge.ly);
    for (const edge of [...edges].reverse()) ctx.lineTo(edge.rx, edge.ry);
    ctx.closePath();
    ctx.fill();
    for (const [index, point] of kept.entries())
      if (scatter(strand * 17 + index, 4) < 0.22)
        glow(ctx, point.x, point.y, 5, colour.parchment, 0.85);
  }
  ctx.globalAlpha = 1;
}

function body(ctx: Ctx, accent: string): void {
  ctx.fillStyle = colour.ink;
  ctx.beginPath();
  ctx.moveTo(800, 230);
  ctx.bezierCurveTo(850, 280, 845, 420, 830, 470);
  ctx.bezierCurveTo(860, 560, 880, 640, 900, 700);
  ctx.lineTo(700, 700);
  ctx.bezierCurveTo(720, 640, 740, 560, 770, 470);
  ctx.bezierCurveTo(755, 420, 750, 280, 800, 230);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(800, 190, 26, 58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = colour.ink;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(800 + side * 38, 300);
    ctx.quadraticCurveTo(800 + side * 110, 420, 800 + side * 96, 560);
    ctx.stroke();
  }
  ctx.fillStyle = accent;
  ctx.fillRect(782, 186, 36, 5);
  glow(ctx, 800, 188, 60, accent, 0.9);
}

function glyph(
  ctx: Ctx,
  kind: number,
  x: number,
  y: number,
  size: number,
  turn: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  const corners = [3, 0, 6, 4][kind % 4] ?? 3;
  if (corners === 0) ctx.arc(0, 0, size, 0, Math.PI * 2);
  else
    for (let corner = 0; corner <= corners; corner += 1) {
      const angle = (corner * Math.PI * 2) / corners;
      ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function aura(ctx: Ctx, archon: number, time: number, accent: string): void {
  for (let index = 0; index < 18; index += 1) {
    const x = 400 + scatter(index, archon + 1) * 800;
    if (archon === 0) {
      const y =
        180 + scatter(index, 7) * 420 + Math.sin(time * 0.6 + index) * 12;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(time * 0.2 + index) * 0.5);
      ctx.fillStyle = colour.inkSoft;
      ctx.fillRect(-10, -34, 20, 68);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, -34, 20, 68);
      ctx.restore();
    } else {
      const rise =
        (time * (archon === 1 ? 60 : 18) + scatter(index, 3) * 700) % 700;
      glow(
        ctx,
        x + Math.sin(time + index) * 20,
        760 - rise,
        archon === 1 ? 10 : 14,
        accent,
        1 - rise / 700,
      );
    }
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  if (archon === 1)
    for (const radius of [150, 205])
      for (let arc = 0; arc < 5; arc += 1) {
        ctx.beginPath();
        ctx.arc(
          800,
          190,
          radius,
          arc * 1.3 + time * 0.1,
          arc * 1.3 + 0.8 + time * 0.1,
        );
        ctx.stroke();
      }
  if (archon === 2) {
    ctx.fillStyle = "rgba(111, 240, 192, 0.25)";
    ctx.beginPath();
    ctx.ellipse(800, 740, 330, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (archon === 0)
    for (let ring = 0; ring < 3; ring += 1) {
      ctx.globalAlpha = 0.5 - ring * 0.15;
      ctx.beginPath();
      ctx.arc(800, 190, 90 + ((time * 30 + ring * 60) % 180), 0, Math.PI * 2);
      ctx.stroke();
    }
  ctx.globalAlpha = 1;
}

// Where the four answering sigils float, for the painter and for hit-testing a tap.
export const sigilPlaces: readonly {
  readonly x: number;
  readonly y: number;
}[] = [
  { x: 520, y: 300 },
  { x: 1080, y: 300 },
  { x: 520, y: 540 },
  { x: 1080, y: 540 },
];

export function paintArchon(
  ctx: Ctx,
  archon: number,
  time: number,
  cloth: Cloth,
  pulse: number,
): void {
  const accent = archonLight[archon]?.mist ?? colour.silver;
  aura(ctx, archon, time, accent);
  cloak(ctx, cloth, accent);
  body(ctx, accent);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  const orbits = [
    [800, 190, 70],
    [704, 560, 40],
    [896, 560, 40],
  ] as const;
  orbits.forEach(([cx, cy, radius], orbit) => {
    for (let index = 0; index < 2; index += 1) {
      const angle = time * (0.7 + orbit * 0.2) + index * Math.PI;
      glyph(
        ctx,
        orbit + index,
        cx + Math.cos(angle) * radius,
        cy + Math.sin(angle) * radius * 0.5,
        12 + pulse * 6,
        time,
      );
    }
  });
}

// The four answering sigils, drawn over the finished frame so they stay crisp wherever they float: Hold, Burn, Release and Offer (dim
// when the wanderer has no heirloom to offer). They pulse when the wanderer answers.
export function paintSigils(
  ctx: Ctx,
  archon: number,
  time: number,
  pulse: number,
  offered: boolean,
): void {
  const accent = archonLight[archon]?.mist ?? colour.silver;
  ctx.lineWidth = 3;
  sigilPlaces.forEach((place, stance) => {
    if (stance === 3 && !offered) ctx.globalAlpha = 0.35;
    glow(ctx, place.x, place.y, 70 + pulse * 30, accent, 0.5);
    ctx.strokeStyle = colour.parchment;
    glyph(
      ctx,
      stance,
      place.x,
      place.y,
      30,
      time * 0.3 * (stance % 2 === 0 ? 1 : -1),
    );
    ctx.fillStyle = colour.parchment;
    ctx.font = "600 24px Georgia, 'Times New Roman', serif";
    ctx.textAlign = "center";
    ctx.fillText(stanceTitle[stance] ?? "", place.x, place.y + 62);
    ctx.globalAlpha = 1;
  });
}
