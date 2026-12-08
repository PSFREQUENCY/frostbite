import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  DoubleSide,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  TorusGeometry,
  type CanvasTexture,
} from "three";

import { symbols } from "../../ui/feed-words.ts";
import { paintedTexture } from "../canvas.ts";

// The symbol the player is on, as a giant hologram over them before the Fate Gate: its glyph on three planes of light turning through
// each other, inside a hypercube (a four-dimensional cube, turned in four dimensions and cast down into three, so its inner cube
// swallows the outer and turns inside out), with two rings and a beam of light rising from the player beneath it. Moving to another
// symbol glitches it over.

const cyan = "#7ff0ff";
// The hypercube's sixteen corners, and its thirty-two edges (corners that differ in one coordinate).
const corners = Array.from({ length: 16 }, (_, n) =>
  [0, 1, 2, 3].map((bit) => ((n >> bit) & 1) * 2 - 1),
);
const edges: (readonly [number, number])[] = [];
for (let a = 0; a < 16; a += 1)
  for (let bit = 0; bit < 4; bit += 1) {
    const b = a ^ (1 << bit);
    if (a < b) edges.push([a, b]);
  }

// A corner turned in the x-w and y-z planes (and z-w more slowly), and cast into three dimensions from w.
export function cast(
  corner: readonly number[],
  turn: number,
): readonly [number, number, number] {
  const [x = 0, y = 0, z = 0, w = 0] = corner;
  const [c1, s1] = [Math.cos(turn), Math.sin(turn)];
  const [c2, s2] = [Math.cos(turn * 0.7), Math.sin(turn * 0.7)];
  const x1 = x * c1 - w * s1;
  const w1 = x * s1 + w * c1;
  const y1 = y * c2 - z * s2;
  const z1 = y * s2 + z * c2;
  const z2 = z1 * Math.cos(turn * 0.4) - w1 * Math.sin(turn * 0.4);
  const w2 = z1 * Math.sin(turn * 0.4) + w1 * Math.cos(turn * 0.4);
  const scale = 1 / (2.6 - w2);
  return [x1 * scale, y1 * scale, z2 * scale];
}

export interface Hologram {
  readonly group: Group;
  // Shows symbol `symbol` at (x, y, z) (the beam rising from the ground beneath), `shown` 0 (gone) to 1, and how big a burst (0 to 1).
  update(
    time: number,
    symbol: number,
    shown: number,
    at: readonly [number, number, number],
    burst: number,
  ): void;
}

export function createHologram(): Hologram {
  const group = new Group();
  const light = (opacity: number): MeshBasicMaterial =>
    new MeshBasicMaterial({
      blending: AdditiveBlending,
      color: cyan,
      depthWrite: false,
      fog: false,
      opacity,
      side: DoubleSide,
      transparent: true,
    });
  const faces: CanvasTexture[] = [];
  const faceOf = (symbol: number): CanvasTexture | null => {
    const known = faces[symbol];
    if (known !== undefined) return known;
    const made = paintedTexture(256, 256, (ink, width, height) => {
      ink.clearRect(0, 0, width, height);
      ink.font = "180px sans-serif";
      ink.textAlign = "center";
      ink.textBaseline = "middle";
      ink.shadowColor = cyan;
      ink.shadowBlur = 24;
      ink.fillStyle = "#e8ffff";
      ink.fillText(symbols[symbol]?.[0] ?? "", width / 2, height / 2 + 8);
    });
    if (made !== null) faces[symbol] = made;
    return made;
  };
  const glyphs = [0, 1, 2].map(() => {
    const plane = new Mesh(new PlaneGeometry(6, 6), light(0.95));
    group.add(plane);
    return plane;
  });
  const cube = new LineSegments(
    new BufferGeometry(),
    new LineBasicMaterial({
      blending: AdditiveBlending,
      color: cyan,
      depthWrite: false,
      fog: false,
      transparent: true,
    }),
  );
  const points = new Float32Array(edges.length * 6);
  cube.geometry.setAttribute("position", new BufferAttribute(points, 3));
  group.add(cube);
  const rings = [3.4, 4].map((radius) => {
    const ring = new Mesh(new TorusGeometry(radius, 0.04, 6, 64), light(0.7));
    group.add(ring);
    return ring;
  });
  // The beam rises from the player and spreads up into the hologram.
  const beam = new Mesh(new ConeGeometry(3, 1, 32, 1, true), light(0.12));
  beam.rotation.x = Math.PI;
  group.add(beam);
  let last = -1;
  let changed = -9;
  return {
    group,
    update(time, symbol, shown, [x, y, z], burst) {
      group.visible = shown > 0;
      if (!group.visible) return;
      if (symbol !== last) {
        last = symbol;
        changed = time;
        const face = faceOf(symbol);
        for (const plane of glyphs) {
          plane.material.map = face;
          plane.material.needsUpdate = true;
        }
      }
      const glitch = Math.max(0, 1 - (time - changed) / 0.45);
      const size = (0.4 + 0.6 * shown) * (1 + burst * 1.5);
      const flicker = 1 - glitch * (Math.sin(time * 90) * 0.5 + 0.5) * 0.6;
      glyphs.forEach((plane, at) => {
        plane.position.set(x + glitch * Math.sin(time * 70 + at) * 0.3, y, z);
        plane.rotation.set(0, time * 0.6 + (at * Math.PI) / 3, 0);
        plane.scale.setScalar(size);
        plane.material.opacity = 0.95 * shown * flicker * (1 - burst);
      });
      const turn = time * 0.8 + glitch * 3;
      edges.forEach(([a, b], at) => {
        for (const [end, corner] of [
          [0, a],
          [1, b],
        ] as const) {
          const [cx, cy, cz] = cast(corners[corner] ?? [], turn);
          points.set(
            [x + cx * 5 * size, y + cy * 5 * size, z + cz * 5 * size],
            at * 6 + end * 3,
          );
        }
      });
      cube.geometry.getAttribute("position").needsUpdate = true;
      cube.material.opacity = shown * flicker * (1 - burst);
      rings.forEach((ring, at) => {
        ring.position.set(x, y, z);
        ring.rotation.set(time * (0.5 + at * 0.3), time * 0.4, at);
        ring.scale.setScalar(size);
      });
      beam.position.set(x, (y - 2) / 2, z);
      beam.scale.set(0.6 * size, Math.max(0.1, y - 2), 0.6 * size);
      beam.material.opacity = 0.14 * shown * (1 - burst);
    },
  };
}
