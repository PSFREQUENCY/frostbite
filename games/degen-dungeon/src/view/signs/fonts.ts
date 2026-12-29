import data from "./data/fonts.json" with { type: "json" };

// The faces the signs are lettered in, bundled with the game (the page may not fetch any): Bungee for painted signs, Tilt Neon for neon
// tubes, Pacifico for script, Bebas Neue for big print and Permanent Marker for what is scrawled. All are open fonts (`assets/`). A
// picture lettered before they are ready is painted again when they are.
export type FaceName = keyof typeof data;
const waiting = new Set<() => void>();
let state: "asked" | "none" | "ready" = "none";

const read = (text: string): Uint8Array<ArrayBuffer> => {
  const letters = atob(text);
  const bytes = new Uint8Array(new ArrayBuffer(letters.length));
  for (let k = 0; k < letters.length; k += 1) bytes[k] = letters.charCodeAt(k);
  return bytes;
};
async function load(): Promise<void> {
  const faces = await Promise.all(
    Object.entries(data).map(([name, text]) =>
      new FontFace(name, read(text).buffer).load(),
    ),
  );
  for (const face of faces) document.fonts.add(face);
  state = "ready";
  for (const paint of waiting) paint();
  waiting.clear();
}

// Paints now, and once more when the faces are ready.
export function lettered(paint: () => void): void {
  paint();
  if (state === "ready") return;
  waiting.add(paint);
  if (state === "asked" || typeof FontFace === "undefined") return;
  state = "asked";
  // A browser that will not have them keeps its own letters.
  void load().catch(() => waiting.clear());
}
export const face = (name: FaceName, size: number): string =>
  `${String(Math.round(size))}px "${name}", "Arial Black", sans-serif`;
