import { sigilPlaces } from "./paint/archon.ts";
import { groundY, horizonY, type SceneModel } from "./scene.ts";

// What is under a point of the stage: a person, a work, one of the Archon's sigils, a peak on the horizon, the ground or the sky. The places
// are the scene's own, the ones the painters drew, so a tap lands on what the player saw.
export type Hit =
  | { readonly kind: "ground" }
  // One of the Archon Peaks on the horizon.
  | { readonly kind: "peak"; readonly peak: number }
  | { readonly kind: "person"; readonly id: number }
  | { readonly kind: "sigil"; readonly stance: number }
  | { readonly kind: "sky" }
  | { readonly kind: "work"; readonly index: number };

export function hitAt(model: SceneModel, x: number, y: number): Hit {
  if (model.mode === "summit") {
    const sigil = sigilPlaces.findIndex(
      (place) => Math.hypot(place.x - x, place.y - y) <= 70,
    );
    return sigil >= 0
      ? { kind: "sigil", stance: sigil }
      : { kind: y < horizonY ? "sky" : "ground" };
  }
  const person = [...model.people]
    .reverse()
    .find(
      (one) =>
        Math.abs(one.x - x) <= 30 &&
        y >= one.y - (one.child ? 90 : 150) &&
        y <= one.y + 12,
    );
  if (person !== undefined) return { id: person.id, kind: "person" };
  const work = model.buildings.find(
    (one) => Math.abs(one.x - x) <= 80 && y >= groundY - 260 && y <= groundY,
  );
  if (work !== undefined) return { index: work.index, kind: "work" };
  const peak = model.peaks.find(
    (mark) =>
      y <= horizonY &&
      y >= horizonY - mark.height &&
      Math.abs(mark.x - x) <= mark.height * 0.3,
  );
  if (peak !== undefined) return { kind: "peak", peak: peak.peak };
  return y < horizonY - 60 ? { kind: "sky" } : { kind: "ground" };
}

// The point of the stage under a point of the page, for a canvas shown with `object-fit: contain` (letterboxed in its box); null outside.
export function stagePoint(
  box: {
    readonly height: number;
    readonly left: number;
    readonly top: number;
    readonly width: number;
  },
  clientX: number,
  clientY: number,
): { readonly x: number; readonly y: number } | null {
  if (box.width <= 0 || box.height <= 0) return null;
  const scale = Math.min(box.width / 1600, box.height / 900);
  const left = box.left + (box.width - 1600 * scale) / 2;
  const top = box.top + (box.height - 900 * scale) / 2;
  const x = (clientX - left) / scale;
  const y = (clientY - top) / scale;
  return x < 0 || y < 0 || x > 1600 || y > 900 ? null : { x, y };
}
