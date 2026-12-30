import {
  AdditiveBlending,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";

import { many, one, type Placed } from "./kit/kit.ts";
import { matte, softBox } from "./kit/matte.ts";
import { painted } from "./signs/neon-board.ts";
import { pictureOf } from "./signs/pen.ts";

// What the Degen Dash is put up out of (`art/kit/dash.py`): gates of lighting truss on sandbagged feet with a neon sign hung in them, a
// chequered line, Miss Mirinda's ticket desk, and the ring of light on the ground at the next gate.
export const turquoise = "#18c4b4";
export const gold = "#f2c14e";
// The sign's case and its edges, one of each for all the gates.
let shared: { readonly casing: Material; readonly trim: Material } | null =
  null;
const finishes = () =>
  (shared ??= {
    casing: matte({ color: "#161c29", metalness: 0.3, roughness: 0.4 }),
    trim: matte({ color: gold, metalness: 0.7, roughness: 0.3 }),
  });

export const piece = (
  parent: Group,
  geometry: BufferGeometry,
  material: Material,
  at: readonly [number, number, number],
  turn: readonly [number, number, number] = [0, 0, 0],
): Mesh => {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
};

// A sign with the word on both faces of something so deep: how wide and tall, how high its middle, and how far along.
function board(
  parent: Group,
  word: string,
  [wide, tall]: readonly [number, number],
  [y, z]: readonly [number, number],
  deep: number,
): void {
  const sign = painted(word, turquoise, wide / tall);
  for (const face of [-1, 1])
    piece(
      parent,
      new PlaneGeometry(wide, tall),
      sign,
      [0, y, z + face * (deep / 2 + 0.004)],
      [0, face < 0 ? Math.PI : 0, 0],
    );
}

// The post as it was modelled is five metres.
const modelled = 5;
const stretch = new Vector3(1, 1, 1);
const unmarked = "#ffffff";
// A gateway across the way the runner comes (local x across, local z along): two towers of truss, a beam of it between them, and the sign
// hung under the beam.
export function gateway(word: string, wide: number, high: number): Group {
  const gate = new Group();
  const lengths = Math.round(wide);
  gate.add(
    many(
      "dashpost",
      [-1, 1].map((side): Placed => [
        new Matrix4()
          .makeTranslation((side * wide) / 2, 0, 0)
          .scale(stretch.set(1, (high + 0.35) / modelled, 1)),
        unmarked,
      ]),
    ),
    many(
      "dashbeam",
      Array.from({ length: lengths }, (_, k): Placed => [
        new Matrix4()
          .makeTranslation(
            (k - (lengths - 1) / 2) * (wide / lengths),
            high + 0.15,
            0,
          )
          .scale(stretch.set(wide / lengths, 1, 1)),
        unmarked,
      ]),
    ),
  );
  const { casing, trim } = finishes();
  const [across, tall, middle] = [wide - 0.75, 0.86, high - 0.55];
  piece(gate, softBox(across, tall, 0.12), casing, [0, middle, 0]);
  for (const edge of [-1, 1])
    piece(gate, softBox(across + 0.06, 0.045, 0.16), trim, [
      0,
      middle + (edge * tall) / 2,
      0,
    ]);
  board(gate, word, [across - 0.08, tall - 0.1], [middle, 0], 0.12);
  return gate;
}

// The chequered line under the arch, painted on the road: three rows of squares, worn where the wheels go.
export function chequered(wide: number): Mesh {
  const size = 32;
  const rows = 3;
  const across = Math.round(wide * 2.5);
  const picture = pictureOf(across * size, rows * size, (pen, w, h) => {
    pen.fillStyle = "#14161c";
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = "#e9eae6";
    for (let k = 0; k < across; k += 1)
      for (let row = k % 2; row < rows; row += 2)
        pen.fillRect(k * size, row * size, size, size);
    pen.fillStyle = "rgb(62 64 70 / 45%)";
    for (let k = 0; k < 900; k += 1) {
      const at = (k * 7_919) % (w * h);
      pen.fillRect(at % w, Math.floor(at / w), 1 + (k % 5), 1 + (k % 2));
    }
  });
  const line = new Mesh(
    new PlaneGeometry(wide, rows / 2.5),
    new MeshStandardMaterial({
      color: picture === null ? "#8b8d90" : "#ffffff",
      map: picture,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      roughness: 0.9,
    }),
  );
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.03;
  line.receiveShadow = true;
  return line;
}

// Miss Mirinda's desk, its front toward the runner (local -z), the day's word on the board over it.
export function ticketDesk(word: string): Group {
  const desk = new Group();
  desk.name = "ticket-desk";
  const counter = one("dashdesk", turquoise);
  counter.rotation.y = Math.PI;
  desk.add(counter);
  board(desk, word, [1.78, 0.48], [2.44, 0.3], 0.07);
  return desk;
}

// A ring of soft light lying on the ground: bright at its edge, a haze inside it, nothing outside.
export function lightRing(radius: number): Mesh {
  const picture = pictureOf(256, 256, (pen, w) => {
    const glow = pen.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    for (const [at, much] of [
      [0, 0.06],
      [0.6, 0.14],
      [0.82, 0.4],
      [0.88, 1],
      [0.91, 1],
      [0.94, 0.3],
      [1, 0],
    ] as const)
      glow.addColorStop(at, `rgb(255 255 255 / ${String(much * 100)}%)`);
    pen.fillStyle = glow;
    pen.fillRect(0, 0, w, w);
  });
  const ring = new Mesh(
    new PlaneGeometry(radius * 2, radius * 2),
    new MeshBasicMaterial({
      blending: AdditiveBlending,
      color: gold,
      depthWrite: false,
      map: picture,
      opacity: picture === null ? 0.3 : 0.85,
      transparent: true,
    }),
  );
  ring.name = "next-gate";
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  ring.renderOrder = 2;
  return ring;
}
