import { floorHeight, paneWidth } from "./glass.ts";
import { hash } from "./hash.ts";
import { superellipse, type Level, type Loft, type Section } from "./loft.ts";
import { coreOf } from "./lots.ts";

// The five designs of Nakasato's towers (`skyline.ts` puts them up): a rounded square that twists a quarter turn as it rises; a waisted
// drum wrapped in a white diagrid that opens out at the top; a glass sail that bows out and back; a slim core carrying cantilevered pods,
// each turned on the last; and a blade that tapers to a needle. Each stands on the footprint the rules keep clear for it.
export type Design = "blade" | "pods" | "sail" | "twist" | "waist";
const designs: readonly Design[] = ["twist", "waist", "sail", "pods", "blade"];
// Above the low buildings round a lot a tower may reach out past its footprint, this far from its middle at most (metres).
export const reach = 13;
export const clear = 26;

export interface Tower {
  // How high it stands above the street, on a hall's roof (0 left out).
  readonly base?: number;
  readonly design: Design;
  readonly height: number;
  readonly x: number;
  readonly z: number;
}
// The tower of a lot, if it has one: where its middle is, how tall, and which design. A tower carrying a company's name has a flat top.
export function towerOf(borough: number, corner: number): Tower | null {
  const core = coreOf(borough, corner);
  if (core === null) return null;
  const [x0, x1, z0, z1] = core.box;
  const roll = hash(borough, corner, 61);
  const crowned = corner === 0 || (corner === 3 && coreOf(borough, 0) === null);
  const pick = designs[Math.floor(roll * (crowned ? 4 : 5))] ?? "twist";
  return {
    design: core.height < 30 && pick === "pods" ? "twist" : pick,
    height: core.height,
    x: (x0 + x1) / 2,
    z: (z0 + z1) / 2,
  };
}

// How wide a round deck a tower's flat top has room for, from its middle (metres).
export const deckOf = ({ design, height }: Tower): number =>
  design === "waist"
    ? height * 0.85 > clear
      ? reach - 0.4
      : 7
    : design === "twist"
      ? 5.6
      : 4;

const levelsOf = (
  height: number,
  count: number,
  shape: (t: number) => Omit<Level, "y">,
): Level[] =>
  Array.from({ length: count + 1 }, (_, k) => ({
    ...shape(k / count),
    y: (k / count) * height,
  }));
const smooth = (from: number, to: number, t: number): number => {
  const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

export interface Lofts {
  readonly glass: Loft;
  readonly neon: Loft;
  readonly shell: Loft;
}
export const u = paneWidth * 4;
export const v = floorHeight * 4;

export function buildTower(
  tower: Tower,
  into: Lofts,
  tint: string,
  trim: string,
  roll: number,
): void {
  const { height, x, z } = tower;
  const rows = Math.max(8, Math.round(height / 4));
  // How far up the low buildings come: a tower only reaches out above them.
  const over = Math.min(0.9, clear / height);
  // A flat white roof, and a band of neon round under it.
  const top = (section: Section, levels: readonly Level[]): void => {
    const last = levels.at(-1) ?? {
      ox: 0,
      oz: 0,
      scale: 1,
      turn: 0,
      y: height,
    };
    into.shell.cap(x, z, section, last, true, "#eef1f4");
    band(section, { ...last, y: last.y - 1.4 });
  };
  const band = (section: Section, from: Level): void => {
    const wider = { ...from, scale: from.scale * 1.025 };
    into.neon.sweep(
      x,
      z,
      section,
      [wider, { ...wider, y: wider.y + 0.7 }],
      trim,
      1,
      1,
    );
  };
  const side = roll > 0.5 ? 1 : -1;
  switch (tower.design) {
    case "twist": {
      const section = superellipse(7.6, 7.6, 4);
      const levels = levelsOf(height, rows, (t) => ({
        ox: 0,
        oz: 0,
        scale: 1 - 0.2 * t,
        turn: side * t * (Math.PI / 2),
      }));
      into.glass.sweep(x, z, section, levels, tint, u, v);
      for (let k = 0; k < 4; k += 1)
        into.shell.ribbon(
          x,
          z,
          section,
          levels,
          () => Math.PI / 4 + (k * Math.PI) / 2,
          1.1,
          0.18,
          "#eef1f4",
        );
      top(section, levels);
      return;
    }
    case "waist": {
      const section = superellipse(7.8, 7.8, 2);
      // It opens out at the top only where that is clear of the low buildings.
      const flares = height * 0.85 > clear;
      const levels = levelsOf(height, rows, (t) => ({
        ox: 0,
        oz: 0,
        scale:
          1 -
          0.26 * Math.sin(Math.PI * Math.min(1, t / 0.85)) +
          (flares ? (reach / 7.8 - 1) * smooth(0.85, 1, t) : 0),
        turn: 0,
      }));
      into.glass.sweep(x, z, section, levels, tint, u, v);
      // A diagrid: ten white ribbons winding one way round, ten the other.
      for (let k = 0; k < 20; k += 1)
        into.shell.ribbon(
          x,
          z,
          section,
          levels,
          (row) =>
            (k * Math.PI) / 5 + (k % 2 === 0 ? 1 : -1) * (row / rows) * 2.2,
          0.55,
          0.12,
          "#eef1f4",
        );
      top(section, levels);
      return;
    }
    case "sail": {
      const section = superellipse(7.8, 4.6, 2.4);
      const bow = reach - 7.8;
      const levels = levelsOf(height, rows, (t) => ({
        ox: side * bow * Math.sin(Math.PI * t) * smooth(0, over, t),
        oz: 0,
        scale: 1 - 0.1 * t,
        turn: side * 0.7 * t,
      }));
      into.glass.sweep(x, z, section, levels, tint, u, v);
      for (const angle of [0, Math.PI])
        into.shell.ribbon(
          x,
          z,
          section,
          levels,
          () => angle,
          1.6,
          0.3,
          "#eef1f4",
        );
      top(section, levels);
      return;
    }
    case "pods": {
      const stem = superellipse(4.6, 4.6, 2);
      const base = tower.base ?? 0;
      const levels = levelsOf(height - base, rows, () => ({
        ox: 0,
        oz: 0,
        scale: 1,
        turn: 0,
      })).map((level) => ({ ...level, y: level.y + base }));
      into.glass.sweep(x, z, stem, levels, tint, u, v, 20);
      for (let k = 0; k < 4; k += 1)
        into.shell.ribbon(
          x,
          z,
          stem,
          levels,
          () => (k * Math.PI) / 2,
          0.8,
          0.12,
          "#eef1f4",
        );
      const pod = superellipse(reach - 1.5, 7.2, 3.2);
      for (let y = clear; y + 6 <= height; y += 13) {
        const turn = ((y - clear) / 13) * 0.62 * side;
        const ring = [0, 0.7, 3, 5.3, 6].map((at, k) => ({
          ox: 0,
          oz: 0,
          scale: k === 0 || k === 4 ? 0.86 : 1,
          turn,
          y: y + at,
        }));
        into.glass.sweep(x, z, pod, ring, tint, u, v);
        into.shell.cap(
          x,
          z,
          pod,
          { ox: 0, oz: 0, scale: 0.86, turn, y },
          false,
          "#eef1f4",
        );
        into.shell.cap(
          x,
          z,
          pod,
          { ox: 0, oz: 0, scale: 0.86, turn, y: y + 6 },
          true,
          "#eef1f4",
        );
        band(pod, { ox: 0, oz: 0, scale: 1, turn, y: y + 2.6 });
      }
      top(stem, levels);
      return;
    }
    case "blade": {
      const section = superellipse(7.8, 5.6, 3);
      const levels = levelsOf(height * 1.12, rows + 4, (t) => ({
        ox: 0,
        oz: 0,
        scale: Math.max(0.03, 1 - 0.97 * t ** 2.4),
        turn: side * 0.3 * t,
      }));
      into.glass.sweep(x, z, section, levels, tint, u, v);
      // Neon lines up its two edges, to the needle.
      for (const angle of [0, Math.PI])
        into.neon.ribbon(x, z, section, levels, () => angle, 0.45, 0.08, trim);
      return;
    }
  }
}
