import { MeshStandardMaterial } from "three";

import { fit, neonWords, pictureOf, tube, type Pen } from "./pen.ts";

// A neon sign on a dark panel: brushed metal behind, a double tube round the edge, and the words in glass tubes. `aspect` is how many
// times wider than tall the panel is, so nothing on it is ever stretched.
const tall = 220;

export function neonBoard(
  pen: Pen,
  width: number,
  height: number,
  text: string,
  ink: string,
): void {
  const wash = pen.createLinearGradient(0, 0, 0, height);
  wash.addColorStop(0, "#20232d");
  wash.addColorStop(0.5, "#0e1017");
  wash.addColorStop(1, "#181b24");
  pen.fillStyle = wash;
  pen.fillRect(0, 0, width, height);
  pen.fillStyle = "rgba(255, 255, 255, 0.022)";
  for (let y = 0; y < height; y += 3) pen.fillRect(0, y, width, 1);
  const edge = Math.min(width, height) * 0.09;
  for (const [inset, colour] of [
    [edge, ink],
    [edge * 1.75, "#ffffff"],
  ] as const)
    tube(pen, colour, edge * (colour === ink ? 0.22 : 0.1), () => {
      pen.beginPath();
      pen.roundRect(
        inset,
        inset,
        width - inset * 2,
        height - inset * 2,
        edge * 1.6,
      );
      pen.stroke();
    });
  const words = fit(
    pen,
    text,
    "Tilt Neon",
    width - edge * 6.4,
    height - edge * 5,
  );
  neonWords(
    pen,
    words,
    "Tilt Neon",
    ink,
    width / 2,
    height / 2 + words.size * 0.04,
  );
}

export function painted(
  text: string,
  ink: string,
  aspect = 2.67,
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: "#11131c",
    emissive: ink,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });
  const wide = Math.min(1_024, Math.max(96, Math.round(tall * aspect)));
  const picture = pictureOf(wide, Math.round(wide / aspect), (pen, w, h) =>
    neonBoard(pen, w, h, text, ink),
  );
  if (picture === null) return material;
  material.map = picture;
  material.emissiveMap = picture;
  material.color.set("#ffffff");
  material.emissive.set("#ffffff");
  material.emissiveIntensity = 0.85;
  return material;
}
