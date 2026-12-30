import {
  BackSide,
  FrontSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  PlaneGeometry,
  type Side,
} from "three";

import { face } from "./signs/fonts.ts";
import { type Pen, pictureOf } from "./signs/pen.ts";

// Degen Dash tickets, as Miss Mirinda fans them out: tall gold card printed in dark ink, a stub to tear off along a line of holes, round
// bites out of the edge at either end of it, and a little of a curl.
const high = 0.165;
const broad = 0.072;
const gold = "#d9a032";
const ink = "#2b1605";

function ticket(pen: Pen, w: number, h: number): void {
  const wash = pen.createLinearGradient(0, 0, w, h);
  for (const [at, tone] of [
    [0, "#f7d977"],
    [0.45, gold],
    [0.6, "#ffe9a3"],
    [1, "#c98a22"],
  ] as const)
    wash.addColorStop(at, tone);
  pen.fillStyle = wash;
  pen.fillRect(0, 0, w, h);
  const tear = h * 0.72;
  pen.strokeStyle = ink;
  for (const [in_, thick] of [
    [0.05, 0.016],
    [0.085, 0.006],
  ] as const) {
    pen.lineWidth = w * thick;
    pen.strokeRect(w * in_, w * in_, w * (1 - in_ * 2), tear - w * in_ * 2);
  }
  pen.setLineDash([w * 0.04, w * 0.035]);
  pen.lineWidth = w * 0.016;
  pen.beginPath();
  pen.moveTo(0, tear);
  pen.lineTo(w, tear);
  pen.stroke();
  pen.setLineDash([]);
  pen.fillStyle = ink;
  const line = (words: string, size: number, y: number, most = 0.78): void => {
    pen.font = face("Bungee", w * size);
    pen.fillText(words, w / 2, y, w * most);
  };
  line("NINE STAGES", 0.095, h * 0.095);
  line("DEGEN", 0.25, h * 0.225, 0.8);
  line("DASH", 0.31, h * 0.36, 0.8);
  // A chequered flag of a band, for the finish.
  const square = (w * 0.8) / 12;
  for (let row = 0; row < 2; row += 1)
    for (let k = row; k < 12; k += 2)
      pen.fillRect(
        w * 0.1 + k * square,
        h * 0.475 + row * square,
        square,
        square,
      );
  line("ADMIT ONE", 0.115, h * 0.625);
  line("NO. 0009", 0.13, h * 0.86);
  pen.globalCompositeOperation = "destination-out";
  for (const x of [0, w]) {
    pen.beginPath();
    pen.arc(x, tear, w * 0.085, 0, Math.PI * 2);
    pen.fill();
  }
  pen.globalCompositeOperation = "source-over";
}

// The card itself, printed on both sides.
function card(): readonly [Mesh, Mesh] {
  const picture = pictureOf(256, 586, ticket);
  const stuff = (side: Side): MeshPhysicalMaterial =>
    new MeshPhysicalMaterial({
      alphaTest: 0.5,
      clearcoat: 0.6,
      clearcoatRoughness: 0.3,
      color: picture === null ? gold : "#ffffff",
      map: picture,
      metalness: 0.3,
      roughness: 0.42,
      side,
    });
  const front = new PlaneGeometry(broad, high, 1, 14);
  const at = front.getAttribute("position");
  for (let k = 0; k < at.count; k += 1)
    at.setZ(k, -0.014 * (at.getY(k) / high + 0.5) ** 2);
  front.translate(0, high * 0.32, 0);
  front.computeVertexNormals();
  const back = front.clone();
  const uv = back.getAttribute("uv");
  for (let k = 0; k < uv.count; k += 1) uv.setX(k, 1 - uv.getX(k));
  return [new Mesh(front, stuff(FrontSide)), new Mesh(back, stuff(BackSide))];
}

// So many of them, held by the stub: where they are held is the group's middle, and each stands up from it (+y), turned a little from the
// last, its front to +z.
export function fanOfTickets(count = 4): Group {
  const sides = card();
  const fan = new Group();
  fan.name = "gold-tickets";
  for (let k = 0; k < count; k += 1) {
    const one = new Group();
    for (const { geometry, material } of sides) {
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = true;
      one.add(mesh);
    }
    one.rotation.z = (k - (count - 1) / 2) * -0.27;
    one.position.z = (k - (count - 1) / 2) * 0.0018;
    fan.add(one);
  }
  return fan;
}
