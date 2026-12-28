import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type CanvasTexture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { hash } from "./hash.ts";
import { canvasOf } from "./textures.ts";

// The street trees, made in code to read as real ones and drawn all at once, one call a kind: palms with a curved, ringed trunk and a
// crown of drooping fronds, and conifers of stacked whorls of needled branches. Each frond and
// branch is a bent card with its leaflets painted on, cut out where the picture is clear.
export type TreeKind = "palm" | "pine";
export interface TreeSpot {
  readonly kind: TreeKind;
  readonly x: number;
  readonly z: number;
}

// A card `length` long and `width` wide along +x, bent down by `droop` metres at its tip, in `steps` pieces.
function card(
  length: number,
  width: number,
  droop: number,
  steps: number,
  lift: number,
): BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = k / steps;
    const x = t * length;
    const y = lift * t - droop * t * t;
    const half = (width / 2) * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.08));
    position.push(x, y, -half, x, y, half);
    normal.push(0, 1, 0, 0, 1, 0);
    uv.push(t, 0, t, 1);
    if (k > 0) {
      const a = (k - 1) * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(position, 3));
  shape.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  return shape;
}

// A trunk: rings of `around` points up a curve, narrowing; its texture runs round it once and up it a metre at a time.
function trunk(
  height: number,
  bottom: number,
  top: number,
  lean: number,
  rows: number,
): BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const around = 7;
  for (let k = 0; k <= rows; k += 1) {
    const t = k / rows;
    const r = bottom + (top - bottom) * t;
    const ox = lean * t * t;
    for (let a = 0; a <= around; a += 1) {
      const angle = (a / around) * Math.PI * 2;
      position.push(ox + Math.cos(angle) * r, t * height, Math.sin(angle) * r);
      normal.push(Math.cos(angle), 0, Math.sin(angle));
      uv.push(a / around, t * height);
      if (k > 0 && a > 0) {
        const p = k * (around + 1) + a;
        const q = p - (around + 1);
        index.push(q - 1, p - 1, q, q, p - 1, p);
      }
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(position, 3));
  shape.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  shape.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  return shape;
}

// Turns a card about the trunk's top: `yaw` round it, tipped `pitch` up, set at `at`.
const placed = (
  shape: BufferGeometry,
  yaw: number,
  pitch: number,
  at: Vector3,
): BufferGeometry =>
  shape.applyMatrix4(
    new Matrix4().compose(
      at,
      new Quaternion()
        .setFromAxisAngle(new Vector3(0, 1, 0), yaw)
        .multiply(
          new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), pitch),
        ),
      new Vector3(1, 1, 1),
    ),
  );

function palmShape(): BufferGeometry {
  const height = 8.5;
  const lean = 0.9;
  const wood = trunk(height, 0.24, 0.16, lean, 8);
  const top = new Vector3(lean, height, 0);
  const fronds = Array.from({ length: 11 }, (_, k) =>
    placed(
      card(3.6, 0.95, 1.9, 6, 0.9),
      (k / 11) * Math.PI * 2 + (k % 2) * 0.2,
      0.15 - (k % 3) * 0.12,
      top,
    ),
  );
  wood.clearGroups();
  const crown = mergeGeometries(fronds);
  return mergeGeometries([wood, crown], true);
}
function pineShape(): BufferGeometry {
  const wood = trunk(7.5, 0.2, 0.06, 0, 4);
  const branches: BufferGeometry[] = [];
  for (let whorl = 0; whorl < 7; whorl += 1) {
    const y = 1.4 + whorl * 0.88;
    const reach = 2.3 * (1 - whorl / 8);
    for (let k = 0; k < 7; k += 1)
      branches.push(
        placed(
          card(reach, reach * 0.9, reach * 0.35, 3, 0.1),
          (k / 7) * Math.PI * 2 + whorl * 0.5,
          0.05,
          new Vector3(0, y, 0),
        ),
      );
  }
  return mergeGeometries([wood, mergeGeometries(branches)], true);
}

// The leaves: a frond's leaflets off its rib, or a branch's needles, in greens, clear between.
const leaves = (palm: boolean): CanvasTexture | null =>
  canvasOf(256, 128, (context) => {
    context.clearRect(0, 0, 256, 128);
    context.strokeStyle = palm ? "#5b6b34" : "#2f4a2c";
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(0, 64);
    context.lineTo(256, 64);
    context.stroke();
    for (let k = 0; k < (palm ? 46 : 140); k += 1) {
      const x = (k / (palm ? 46 : 140)) * 250 + 4;
      const reach = palm
        ? 58 * Math.sin(Math.PI * Math.min(1, x / 240 + 0.06))
        : 34 + hash(k, 2, 3) * 26;
      const shade = Math.round(hash(k, 1, 3) * 40);
      context.strokeStyle = palm
        ? `rgb(${String(70 + shade)}, ${String(118 + shade)}, ${String(48 + shade / 2)})`
        : `rgb(${String(34 + shade / 2)}, ${String(80 + shade)}, ${String(44 + shade / 2)})`;
      context.lineWidth = palm ? 4 : 2;
      for (const side of [-1, 1]) {
        context.beginPath();
        context.moveTo(x, 64);
        context.lineTo(x + (palm ? 18 : 8), 64 + side * reach);
        context.stroke();
      }
    }
  });
const bark = (palm: boolean): CanvasTexture | null =>
  canvasOf(64, 64, (context) => {
    context.fillStyle = palm ? "#8a7458" : "#5a4532";
    context.fillRect(0, 0, 64, 64);
    for (let k = 0; k < (palm ? 4 : 60); k += 1) {
      context.fillStyle = "rgba(0, 0, 0, 0.25)";
      if (palm) context.fillRect(0, k * 16, 64, 4);
      else context.fillRect(hash(k, 1, 1) * 64, hash(k, 2, 1) * 64, 2, 10);
    }
  });

export function buildTrees(
  spots: readonly TreeSpot[],
): readonly InstancedMesh[] {
  return (["palm", "pine"] as const).map((kind) => {
    const mine = spots.filter((spot) => spot.kind === kind);
    const palm = kind === "palm";
    const leaf = new MeshStandardMaterial({
      alphaTest: 0.45,
      color: "#ffffff",
      roughness: 0.8,
      side: DoubleSide,
    });
    const wood = new MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.95,
    });
    const [picture, grain] = [leaves(palm), bark(palm)];
    if (picture === null || grain === null) {
      leaf.color.set(palm ? "#4f8a3a" : "#2f6f57");
      leaf.alphaTest = 0;
      wood.color.set(palm ? "#8a6a4a" : "#5a4532");
    } else {
      leaf.map = picture;
      wood.map = grain;
    }
    const mesh = new InstancedMesh(
      palm ? palmShape() : pineShape(),
      [wood, leaf],
      Math.max(1, mine.length),
    );
    mesh.name = `${kind}-trees`;
    mesh.count = mine.length;
    mine.forEach(({ x, z }, index) => {
      const size = 0.85 + hash(x, z, 4) * 0.3;
      mesh.setMatrixAt(
        index,
        new Matrix4().compose(
          new Vector3(x, 0, z),
          new Quaternion().setFromAxisAngle(
            new Vector3(0, 1, 0),
            hash(z, x, 6) * Math.PI * 2,
          ),
          new Vector3(size, size, size),
        ),
      );
    });
    return mesh;
  });
}
