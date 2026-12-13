import {
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from "three";

import { symbols } from "../../ui/feed-words.ts";
import { lettering, paintedTexture } from "../canvas.ts";
import { glow } from "../clay.ts";
import { createSpring, domed } from "./bulge.ts";

// The Fate Gate's twenty-one symbols, set round its arch and down its pillars. They sleep dark until the way in wakes them: one after
// another, from the foot of the left pillar up, over the arch and down the right, each flips over like a coin, pops out bright and
// settles glowing. The symbol the player is on bulges out of the stone on a spring, swelling past its size and wobbling back, each time
// the arrows or Tab move to it; when fate is asked it swells bigger still, and a ripple of bulges runs out from it round the gate.

// Half the gate's width (pillar to pillar) and the height its arch springs from, before the gate is scaled up to stand in the cave.
export const span = 4.6;
export const top = 6.4;

// Where each of the twenty-one symbols sits: along the arch, then down both pillars.
export function symbolSpot(at: number): readonly [number, number] {
  if (at < 11) {
    const angle = Math.PI * (0.06 + (0.88 * at) / 10);
    return [Math.cos(angle) * span, top + Math.sin(angle) * span];
  }
  const row = (at - 11) % 5;
  const side = at < 16 ? -1 : 1;
  return [side * span, top - 0.9 - row * 1.1];
}

// The order they wake in: up the left pillar, over the arch from left to right, and down the right pillar.
const wakeOrder = [
  15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0, 16, 17, 18, 19, 20,
];
export const rankOf = (at: number): number => wakeOrder.indexOf(at);

export interface SymbolMoment {
  // The symbol the player is on (-1 for none), how far the symbols have woken (0 to 1), and seconds since fate was asked (below 0
  // before).
  readonly hover: number;
  readonly wake: number;
  readonly picked: number;
}

const ease = (t: number): number => {
  const f = Math.max(0, Math.min(1, t));
  return f * f * (3 - 2 * f);
};

export function createSymbols(gate: Group): {
  update(time: number, now: SymbolMoment): void;
} {
  const face = domed(new RingGeometry(0, 0.42, 32, 6), 0.42);
  const rimShape = new CylinderGeometry(0.5, 0.5, 0.1, 32);
  const medallions = symbols.map(([glyph], at) => {
    const ink = paintedTexture(128, 128, (pen, width, height) => {
      pen.fillStyle = "#1a0a2a";
      pen.beginPath();
      pen.arc(width / 2, height / 2, 60, 0, Math.PI * 2);
      pen.fill();
      lettering(
        pen,
        glyph,
        width / 2,
        height / 2 + 4,
        64,
        "#fff3c0",
        "sans-serif",
      );
    });
    const holder = new Group();
    const [x, y] = symbolSpot(at);
    holder.position.set(x, y, -3.08);
    const disc = new Mesh(
      face,
      new MeshBasicMaterial({
        color: "#ffffff",
        fog: false,
        map: ink,
        side: DoubleSide,
      }),
    );
    disc.position.z = 0.03;
    const rim = new Mesh(rimShape, glow("#f2c74a", 1.4));
    rim.rotation.x = Math.PI / 2;
    rim.position.z = -0.04;
    holder.add(disc, rim);
    gate.add(holder);
    return { disc, holder, rim, spring: createSpring() };
  });
  let last = -1;
  return {
    update(time, { hover, picked, wake }) {
      const dt = last < 0 ? 0 : Math.max(0, time - last);
      last = time;
      const chosen = ease(picked / 0.5);
      medallions.forEach(({ disc, holder, rim, spring }, at) => {
        const rank = rankOf(at);
        const life = ease((wake - (rank / 21) * 0.85) / 0.15);
        const pop = Math.sin(life * Math.PI);
        const away = Math.abs(rank - rankOf(hover));
        const ripple =
          picked < 0 ? 0 : 0.8 * Math.exp(-((picked * 16 - away) ** 2) / 2);
        const lift = spring.to(
          life < 1 ? 0 : at === hover ? 1 + 1.2 * chosen : ripple,
          dt,
        );
        const pulse = life < 1 ? 1 : 1 + Math.sin(time * 3 + at * 0.7) * 0.06;
        const size =
          (0.75 + 0.25 * life + 0.8 * pop) * pulse * (1 + 0.7 * lift);
        holder.scale.setScalar(size);
        holder.position.z = -3.08 + 0.45 * lift;
        holder.rotation.y = (1 - life) * Math.PI * 2;
        disc.scale.set(1, 1, 0.15 + 1.4 * Math.max(0, lift));
        disc.material.color.setScalar(0.12 + 0.88 * life + 1.6 * pop);
        rim.material.emissiveIntensity = 0.08 + 1.32 * life + 2 * pop;
      });
    },
  };
}
