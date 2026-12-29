import type { Figure } from "./figure.ts";
import { mix } from "./springs.ts";

// Swimming, with the actor's own feet put at the water's surface: treading it upright, chin clear, hands sculling and legs turning under
// them; and as they get going (`going`, 0 to 1), stretched out along the surface in a front crawl, one arm over after the other, the
// body rolling to each and the head coming round to breathe. Those on four legs paddle, back awash and head up.
const sides = [
  ["L", 1],
  ["R", -1],
] as const;

export function swimOn(
  figure: Figure,
  quad: boolean,
  going: number,
  time: number,
  hip: number,
  tall: number,
): void {
  const bob = Math.sin(time * 1.9) * 0.025 * tall;
  const stroke = time * mix(3.1, 6.4, going);
  if (quad) {
    figure.shift("root", 0, bob - hip * mix(1.12, 1.02, going), 0);
    figure.turn("root", mix(-0.3, -0.12, going), 0, Math.sin(stroke) * 0.05);
    figure.turn("neck", -0.25);
    sides.forEach(([side, way]) => {
      const beat = Math.sin(stroke + (way > 0 ? 0 : Math.PI));
      const fold = Math.cos(stroke + (way > 0 ? 0 : Math.PI));
      figure.turn(`fleg.${side}`, -0.45 + beat * 0.75);
      figure.turn(`fshin.${side}`, 0.7 + fold * 0.55);
      figure.turn(`bleg.${side}`, 0.25 - beat * 0.65);
      figure.turn(`bshin.${side}`, 0.3 + fold * 0.45);
    });
    return;
  }
  // Upright the chin is at the surface; stretched out, the back is.
  figure.shift(
    "root",
    0,
    bob + mix(-tall * 0.74, -hip + tall * 0.02, going),
    0,
  );
  const roll = Math.sin(stroke) * 0.34 * going;
  figure.turn("root", mix(0.12, 1.42, going), 0, 0);
  figure.turn("body", 0, roll, 0);
  figure.turn("head", mix(-0.1, -0.95, going), -roll * 1.6, 0);
  sides.forEach(([side, way]) => {
    const phase = stroke + (way > 0 ? 0 : Math.PI);
    // Over and round: from by the hip, back and up out of the water, over the head and down through it.
    const round = -((phase % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const scull = Math.sin(time * 4.2 + (way > 0 ? 0 : 0.5));
    const out = way * mix(1.05 + scull * 0.22, 0.16, going);
    figure.turn(`arm.${side}`, mix(-0.5, round, going), 0, out);
    figure.turn(
      `fore.${side}`,
      mix(-0.45, -0.25 - 0.6 * Math.max(0, Math.sin(phase + 0.6)), going),
      0,
      mix(way * scull * 0.35, 0, going),
    );
    const kick = Math.sin(time * mix(4.5, 14, going) + (way > 0 ? 0 : Math.PI));
    figure.turn(
      `leg.${side}`,
      mix(-0.55 + kick * 0.45, kick * 0.24, going),
      0,
      way * mix(0.24, 0.05, going),
    );
    figure.turn(
      `shin.${side}`,
      mix(0.8 - kick * 0.4, 0.16 - kick * 0.14, going),
    );
    figure.turn(`foot.${side}`, mix(0.2, 0.75, going));
  });
}
