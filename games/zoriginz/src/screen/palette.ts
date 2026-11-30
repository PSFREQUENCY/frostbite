// The colours of ZoriginZ: bold ink silhouettes over washes of seasonal light, gold for what the hand can touch, and one accent for each
// Archon (silver, sun-gold and aurora jade). Seasons and moods pick a sky; the focal shader dissolves everything far into the mist colour.
export const colour = {
  danger: "#d9465f",
  ember: "#ff7a3d",
  gold: "#f2c14e",
  ink: "#14101f",
  inkSoft: "#2a2438",
  jade: "#5fd4a0",
  parchment: "#f3e9d2",
  silver: "#cfd8e8",
  smoke: "#6b6470",
  text: "#f3e9d2",
  yellow: "#ffd23f",
} as const;

export interface Sky {
  readonly bottom: string;
  readonly mist: string;
  readonly top: string;
}

// Spring, summer, autumn and winter skies, and the sky of a troubled place (ash in the air).
export const skies: readonly Sky[] = [
  { bottom: "#f6d6b8", mist: "#e9d9cf", top: "#7fb4d8" },
  { bottom: "#ffe3a3", mist: "#f4e6c4", top: "#4f8fd1" },
  { bottom: "#f3a76b", mist: "#e8c3a6", top: "#5a6fa8" },
  { bottom: "#c9d6e6", mist: "#d7dfea", top: "#3b4a6b" },
];
export const ashSky: Sky = {
  bottom: "#a08f86",
  mist: "#9a9091",
  top: "#3e3a45",
};

// Each Archon's light: the colour of its glyphs, its aura and the mist at its summit.
export const archonLight: readonly Sky[] = [
  { bottom: "#d7dce6", mist: "#c9d3e6", top: "#1c1f2b" },
  { bottom: "#ffcf7a", mist: "#ffb347", top: "#3a1a12" },
  { bottom: "#a8f2da", mist: "#6ff0c0", top: "#0f2a2a" },
];

// The land under each kind of terrain, as a near and a far tone.
export const landTone: Readonly<Record<string, readonly [string, string]>> = {
  crags: ["#5b5a66", "#8d8b97"],
  forest: ["#2f5a44", "#6e8f7a"],
  hills: ["#6f7d4f", "#a3ad83"],
  marsh: ["#4a6359", "#86998f"],
  meadow: ["#7fa35a", "#b5c98f"],
  steppe: ["#b59a5f", "#d6c290"],
};

// A colour as three channels from 0 to 1, for the shader's uniforms.
export function hex(value: string): readonly [number, number, number] {
  const digits = /^#([0-9a-f]{6})$/iu.exec(value)?.[1] ?? "000000";
  const part = (at: number): number =>
    Number.parseInt(digits.slice(at, at + 2), 16) / 255;
  return [part(0), part(2), part(4)];
}
