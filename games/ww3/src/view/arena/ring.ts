import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshToonMaterial,
  PlaneGeometry,
  RepeatWrapping,
  TorusGeometry,
  type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { daubs, lettering, paintedTexture } from "../canvas.ts";
import { clay, metal } from "../clay.ts";

// The ring: a canvas mat with the WW3 crest painted in its middle, a skirted apron, four steel posts with padded turnbuckles, three
// ropes a side in the show's colours, steel steps at two corners, and the raised deck it all stands on. The mat is the rules' floor
// (y = 0); the arena floor is a metre below. Pieces that share a paint are merged, so the whole ring is a handful of draws.

export const ropeHeights = [0.42, 0.84, 1.26] as const;
export const ringHalf = 3.0;
export const postAt = 3.2;
export const apronHalf = 3.75;
export const deck = 1.0;

function merged(parts: readonly BufferGeometry[], material: Material): Mesh {
  const mesh = new Mesh(mergeGeometries([...parts]) ?? new BufferGeometry(), material);
  for (const part of parts) part.dispose();
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function matTexture(): MeshToonMaterial {
  const texture = paintedTexture(1024, 1024, (ink, width, height) => {
    ink.fillStyle = "#ddd0b2";
    ink.fillRect(0, 0, width, height);
    daubs(ink, width, height, ["#cbbb98", "#e6dbc0", "#bba57e"], 260, 11);
    ink.strokeStyle = "#3a1f5a";
    ink.lineWidth = 26;
    ink.strokeRect(40, 40, width - 80, height - 80);
    ink.fillStyle = "rgba(58, 31, 90, 0.92)";
    ink.beginPath();
    ink.arc(width / 2, height / 2, 250, 0, Math.PI * 2);
    ink.fill();
    ink.lineWidth = 18;
    ink.strokeStyle = "#f2c74a";
    ink.stroke();
    lettering(ink, "WW3", width / 2, height / 2 - 30, 190, "#f2c74a");
    lettering(ink, "CRYPTO CHAMPIONSHIP", width / 2, height / 2 + 105, 40, "#efe3c8");
    lettering(ink, "WRESTLING", width / 2, height / 2 + 150, 40, "#efe3c8");
  });
  return new MeshToonMaterial({ color: "#ffffff", map: texture });
}

function apronTexture(): MeshToonMaterial {
  const texture = paintedTexture(1024, 128, (ink, width, height) => {
    ink.fillStyle = "#2a1640";
    ink.fillRect(0, 0, width, height);
    daubs(ink, width, height, ["#3a1f5a", "#1f0f33", "#4a2a6a"], 120, 5);
    lettering(ink, "WW3 · CRYPTO CHAMPIONSHIP WRESTLING", width / 2, height / 2, 54, "#f2c74a");
  });
  if (texture !== null) {
    texture.wrapS = RepeatWrapping;
    texture.repeat.set(1, 1);
  }
  return new MeshToonMaterial({ color: "#ffffff", map: texture });
}

export interface Ring {
  readonly group: Group;
  // The ropes' colours, for the show and its belts: top, middle, bottom.
  dispose(): void;
}

export function createRing(): Ring {
  const group = new Group();
  const mat = new Mesh(new BoxGeometry(ringHalf * 2 + 0.7, 0.12, ringHalf * 2 + 0.7), [
    clay("#efe3c8"),
    clay("#efe3c8"),
    matTexture(),
    clay("#efe3c8"),
    clay("#efe3c8"),
    clay("#efe3c8"),
  ]);
  mat.position.y = -0.06;
  mat.receiveShadow = true;
  group.add(mat);
  // The apron: four skirt panels from the mat's edge down to the floor.
  const apron = apronTexture();
  for (const [x, z, turn] of [
    [0, apronHalf, 0],
    [0, -apronHalf, Math.PI],
    [apronHalf, 0, Math.PI / 2],
    [-apronHalf, 0, -Math.PI / 2],
  ] as const) {
    const skirt = new Mesh(new PlaneGeometry(apronHalf * 2, deck), apron);
    skirt.position.set(x, -deck / 2, z);
    skirt.rotation.y = turn;
    skirt.receiveShadow = true;
    group.add(skirt);
  }
  const edge = new Mesh(new BoxGeometry(apronHalf * 2, 0.08, apronHalf * 2), clay("#1f0f33"));
  edge.position.y = -0.1;
  group.add(edge);
  // Posts, pads and ropes.
  const posts: BufferGeometry[] = [];
  const pads: BufferGeometry[] = [];
  const ropes: [BufferGeometry[], BufferGeometry[], BufferGeometry[]] = [[], [], []];
  for (const cx of [-1, 1])
    for (const cz of [-1, 1]) {
      const post = new CylinderGeometry(0.075, 0.085, deck + 1.5, 12);
      post.translate(cx * postAt, (1.5 - deck) / 2, cz * postAt);
      posts.push(post);
      for (const y of ropeHeights) {
        const pad = new BoxGeometry(0.22, 0.24, 0.22);
        pad.rotateY(Math.PI / 4);
        pad.translate(cx * (postAt - 0.08), y, cz * (postAt - 0.08));
        pads.push(pad);
      }
    }
  ropeHeights.forEach((y, level) => {
    for (const [x, z, along] of [
      [0, postAt - 0.1, "x"],
      [0, -(postAt - 0.1), "x"],
      [postAt - 0.1, 0, "z"],
      [-(postAt - 0.1), 0, "z"],
    ] as const) {
      const rope = new CylinderGeometry(0.032, 0.032, (postAt - 0.1) * 2, 8);
      rope.rotateZ(Math.PI / 2);
      if (along === "z") rope.rotateY(Math.PI / 2);
      rope.translate(x, y, z);
      ropes[level]?.push(rope);
    }
  });
  group.add(merged(posts, metal("#c8ccd4")));
  group.add(merged(pads, clay("#3a1f5a", { prints: 0.06 })));
  const ropeColours = ["#f2c74a", "#efe3c8", "#e0464a"] as const;
  ropes.forEach((parts, level) => group.add(merged(parts, clay(ropeColours[2 - level] ?? "#efe3c8", { prints: 0.02 }))));
  // Steel steps at two corners.
  const steps: BufferGeometry[] = [];
  for (const [cx, cz] of [
    [1, 1],
    [-1, 1],
  ] as const)
    for (let stair = 0; stair < 3; stair += 1) {
      const block = new BoxGeometry(0.9, (deck * (3 - stair)) / 3, 0.42);
      block.rotateY(cx * cz > 0 ? Math.PI / 4 : -Math.PI / 4);
      block.translate(cx * (apronHalf + 0.35 + stair * 0.28), -deck + (deck * (3 - stair)) / 6, cz * (apronHalf + 0.35 + stair * 0.28));
      steps.push(block);
    }
  group.add(merged(steps, metal("#6e7480")));
  // Turnbuckle rings where the ropes meet the posts.
  const knots: BufferGeometry[] = [];
  for (const cx of [-1, 1])
    for (const cz of [-1, 1])
      for (const y of ropeHeights) {
        const knot = new TorusGeometry(0.05, 0.015, 6, 12);
        knot.translate(cx * (postAt - 0.05), y, cz * (postAt - 0.05));
        knots.push(knot);
      }
  group.add(merged(knots, metal("#f2c74a")));
  return {
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh) object.geometry.dispose();
      });
    },
    group,
  };
}
