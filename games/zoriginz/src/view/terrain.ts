import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  type Scene,
} from "three";

import { earth, groundColour } from "./colours.ts";
import { createFlora } from "./flora.ts";
import { chunkSize, groundAt, townAt } from "./space.ts";

// The ground, streamed. Around the chunk the wanderer stands in, a window of 5 by 5 chunks is built as height-field meshes (with their
// trees, rocks, reeds and grass); when the wanderer crosses into a new chunk the window moves with them, the chunks ahead are built first
// (a few a frame), and those left two chunks behind are let go. Beyond the window a single coarse ring of land runs 2.6 km to the haze,
// low in detail and cheap, so the horizon is real land: the Focus-Horizon, in geometry.
export const windowRadius = 2;
const segments = 32;
const ringSpan = 2_600;
const ringCells = 72;

export interface Terrain {
  // The ground's height under a point of the scene (metres from the centre chunk's middle).
  heightAt(x: number, z: number): number;
  // Moves the window to centre on chunk (cx, cy), building the chunks ahead of `heading` first; call each frame (it builds a few a frame).
  update(cx: number, cy: number, heading: number, season: number): void;
  // Chunks still waiting to be built.
  pending(): number;
  readonly group: Group;
}

const material = new MeshStandardMaterial({
  metalness: 0,
  roughness: 0.96,
  vertexColors: true,
});
const colour = new Color();

function chunkMesh(
  seed: number,
  chunkX: number,
  chunkY: number,
  season: number,
): Mesh {
  const geometry = new PlaneGeometry(chunkSize, chunkSize, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.getAttribute("position");
  const colours = new Float32Array(position.count * 3);
  const town = townAt(seed, chunkX, chunkY);
  for (let index = 0; index < position.count; index += 1) {
    const lx = position.getX(index);
    const lz = position.getZ(index);
    const wx = chunkX * chunkSize + lx;
    const wz = chunkY * chunkSize + lz;
    const height = groundAt(seed, wx, wz);
    position.setY(index, height);
    groundColour(seed, wx, wz, height, season, colour);
    const reach = Math.hypot(lx, lz);
    const path = Math.abs(lx) < 2.2 || Math.abs(lz) < 2.2;
    if (town && (reach < 14 || (path && reach < 44)))
      colour.lerp(earth, reach < 14 ? 0.85 : 0.6);
    colours.set([colour.r, colour.g, colour.b], index * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.add(
    createFlora(seed, chunkX, chunkY, season, (lx, lz) =>
      groundAt(seed, chunkX * chunkSize + lx, chunkY * chunkSize + lz),
    ),
  );
  return mesh;
}

// The coarse land beyond the window: a square grid 2.6 km across with the window's square left open.
function ringMesh(seed: number, cx: number, cy: number, season: number): Mesh {
  const step = ringSpan / ringCells;
  const inner = (windowRadius + 0.5) * chunkSize - step;
  const positions: number[] = [];
  const colours: number[] = [];
  const at = (gx: number, gz: number): void => {
    const x = -ringSpan / 2 + gx * step;
    const z = -ringSpan / 2 + gz * step;
    const height = groundAt(seed, cx * chunkSize + x, cy * chunkSize + z) - 0.6;
    groundColour(
      seed,
      cx * chunkSize + x,
      cy * chunkSize + z,
      height,
      season,
      colour,
    );
    positions.push(x, height, z);
    colours.push(colour.r, colour.g, colour.b);
  };
  for (let gz = 0; gz < ringCells; gz += 1)
    for (let gx = 0; gx < ringCells; gx += 1) {
      const x = -ringSpan / 2 + (gx + 0.5) * step;
      const z = -ringSpan / 2 + (gz + 0.5) * step;
      if (Math.abs(x) < inner && Math.abs(z) < inner) continue;
      at(gx, gz);
      at(gx, gz + 1);
      at(gx + 1, gz);
      at(gx + 1, gz);
      at(gx, gz + 1);
      at(gx + 1, gz + 1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(positions), 3),
  );
  geometry.setAttribute(
    "color",
    new BufferAttribute(new Float32Array(colours), 3),
  );
  geometry.computeVertexNormals();
  return new Mesh(geometry, material);
}

const keyOf = (x: number, y: number): string => `${String(x)},${String(y)}`;

export function createTerrain(
  scene: Scene,
  seed: number,
  perFrame = 4,
): Terrain {
  const group = new Group();
  scene.add(group);
  const built = new Map<
    string,
    { readonly mesh: Mesh; readonly x: number; readonly y: number }
  >();
  let centre = { cx: 0, cy: 0, season: -1 };
  let fresh = true;
  let queue: { readonly x: number; readonly y: number }[] = [];
  let ring: Mesh | null = null;
  // Lets a chunk go: its own ground, and the per-chunk instance buffers of its flora (the flora's shapes are shared, and kept).
  const release = (mesh: Mesh): void => {
    mesh.geometry.dispose();
    mesh.traverse((part) => {
      if (part instanceof InstancedMesh) part.dispose();
    });
    group.remove(mesh);
  };
  return {
    group,
    heightAt: (x, z) =>
      groundAt(seed, centre.cx * chunkSize + x, centre.cy * chunkSize + z),
    pending: () => queue.length,
    update(cx, cy, heading, season) {
      if (
        fresh ||
        cx !== centre.cx ||
        cy !== centre.cy ||
        season !== centre.season
      ) {
        fresh = false;
        if (season !== centre.season) {
          for (const chunk of built.values()) release(chunk.mesh);
          built.clear();
        }
        centre = { cx, cy, season };
        for (const [key, chunk] of built)
          if (
            Math.max(Math.abs(chunk.x - cx), Math.abs(chunk.y - cy)) >
            windowRadius + 1
          ) {
            built.delete(key);
            release(chunk.mesh);
          } else
            chunk.mesh.position.set(
              (chunk.x - cx) * chunkSize,
              0,
              (chunk.y - cy) * chunkSize,
            );
        const ahead = [
          Math.sin((heading * Math.PI) / 4),
          -Math.cos((heading * Math.PI) / 4),
        ];
        queue = [];
        for (let dy = -windowRadius; dy <= windowRadius; dy += 1)
          for (let dx = -windowRadius; dx <= windowRadius; dx += 1)
            if (!built.has(keyOf(cx + dx, cy + dy)))
              queue.push({ x: cx + dx, y: cy + dy });
        const rank = (chunk: {
          readonly x: number;
          readonly y: number;
        }): number =>
          Math.hypot(chunk.x - cx, chunk.y - cy) -
          ((chunk.x - cx) * (ahead[0] ?? 0) +
            (chunk.y - cy) * (ahead[1] ?? 0)) *
            0.6;
        queue.sort((a, b) => rank(a) - rank(b));
        if (ring !== null) release(ring);
        ring = ringMesh(seed, cx, cy, season);
        group.add(ring);
      }
      for (const chunk of queue.splice(0, perFrame)) {
        const mesh = chunkMesh(seed, chunk.x, chunk.y, season);
        mesh.position.set(
          (chunk.x - cx) * chunkSize,
          0,
          (chunk.y - cy) * chunkSize,
        );
        group.add(mesh);
        built.set(keyOf(chunk.x, chunk.y), { mesh, x: chunk.x, y: chunk.y });
      }
    },
  };
}
