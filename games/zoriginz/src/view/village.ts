import {
  Group,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  type Object3D,
} from "three";

import { works, type Settlement } from "../rules/types.ts";
import { ball, box, cone, cylinder, model, roof, type Part } from "./kit.ts";
import { scatterOf, workSpot } from "./space.ts";

// A settlement in three dimensions: its six works around the square, each built from the kit at a size that grows with its level, and a
// broken, blackened ruin where a work has fallen below what it was. A thriving place lights its windows and lanterns; a troubled one is
// dark. The mill's sails turn, the forge burns, the shrine's lantern and the watch's brazier glow (and bloom). The well marks the square.
const stone = "#9a8f80";
const timber = "#6b4a32";
const plaster = "#d8c9a8";
const roofTile = "#7a3b2a";
const thatch = "#a8884a";
const char = "#2a2420";

const shapes: Readonly<Record<string, (s: number) => Part[]>> = {
  forge: (s) => [
    { at: [0, 2 * s, 0], colour: stone, geometry: box(9 * s, 4 * s, 7 * s) },
    {
      at: [0, 4 * s, 0],
      colour: roofTile,
      geometry: roof(7.6 * s, 2.2 * s, 9.6 * s),
    },
    {
      at: [-3 * s, 5.5 * s, -1.5 * s],
      colour: stone,
      geometry: box(1.6 * s, 7 * s, 1.6 * s),
    },
    {
      at: [1.5, 0.6, 3.6 * s],
      colour: "#3c3c44",
      geometry: box(1.2, 1.2, 0.8),
    },
  ],
  granary: (s) => [
    {
      at: [0, 2.6 * s, 0],
      colour: plaster,
      geometry: box(12 * s, 5.2 * s, 8 * s),
    },
    {
      at: [0, 5.2 * s, 0],
      colour: thatch,
      geometry: roof(9 * s, 3.4 * s, 13 * s),
    },
    ...[-3.5, 0, 3.5].map((x): Part => ({
      at: [x * s, 3 * s, 4.05 * s],
      colour: "#3a2c22",
      geometry: box(1.1, 1.3, 0.12),
    })),
    {
      at: [3.5 * s, 7 * s, 1.5 * s],
      colour: stone,
      geometry: box(1 * s, 4 * s, 1 * s),
    },
    { at: [0, 1.2, 4.05 * s], colour: timber, geometry: box(2.2, 2.4, 0.2) },
  ],
  market: (s) =>
    [-1, 0, 1].flatMap((stall): Part[] => [
      {
        at: [stall * 5 * s, 1.2, 0],
        colour: timber,
        geometry: box(3.6 * s, 1, 2),
      },
      {
        at: [stall * 5 * s, 3, 0],
        colour: stall === 0 ? "#b8503a" : "#d9b45a",
        geometry: box(4.2 * s, 0.15, 3),
        turn: [0.18, 0, 0],
      },
      {
        at: [stall * 5 * s - 1.8 * s, 1.5, -1],
        colour: timber,
        geometry: box(0.2, 3, 0.2),
      },
      {
        at: [stall * 5 * s + 1.8 * s, 1.5, -1],
        colour: timber,
        geometry: box(0.2, 3, 0.2),
      },
      {
        at: [stall * 5 * s, 0.4, 1.8],
        colour: "#8a6a3a",
        geometry: box(0.8, 0.8, 0.8),
      },
    ]),
  mill: (s) => [
    {
      at: [0, 6 * s, 0],
      colour: stone,
      geometry: cylinder(3.6 * s, 4.6 * s, 12 * s, 14),
    },
    {
      at: [0, 13.4 * s, 0],
      colour: roofTile,
      geometry: cone(4.2 * s, 3.2 * s, 14),
    },
    { at: [0, 1.2, 4.5 * s], colour: timber, geometry: box(1.6, 2.4, 0.4) },
  ],
  shrine: (s) => [
    { at: [0, 0.3, 0], colour: stone, geometry: box(7 * s, 0.6, 7 * s) },
    ...[-1, 1].flatMap((x): Part[] =>
      [-1, 1].map((z): Part => ({
        at: [x * 2.6 * s, 2.6 * s, z * 2.6 * s],
        colour: plaster,
        geometry: cylinder(0.3, 0.35, 4.6 * s, 8),
      })),
    ),
    {
      at: [0, 5.6 * s, 0],
      colour: "#3b5a6b",
      geometry: cylinder(0, 4.4 * s, 3.4 * s, 4),
      turn: [0, Math.PI / 4, 0],
    },
  ],
  watch: (s) => [
    ...[-1, 1].flatMap((x): Part[] =>
      [-1, 1].map((z): Part => ({
        at: [x * 1.6, 7 * s, z * 1.6],
        colour: timber,
        geometry: box(0.4, 14 * s, 0.4),
      })),
    ),
    { at: [0, 13 * s, 0], colour: timber, geometry: box(4.4, 0.4, 4.4) },
    {
      at: [0, 15.6 * s, 0],
      colour: roofTile,
      geometry: cone(3.4, 2.6, 4),
      turn: [0, Math.PI / 4, 0],
    },
    { at: [2.3, 14.6 * s, 0], colour: "#9a2f3a", geometry: box(0.1, 1.4, 2.4) },
  ],
};

function ruin(seed: number, index: number): Part[] {
  const random = scatterOf(seed + index * 977);
  return Array.from({ length: 7 }, (_, piece): Part => {
    const height = 0.6 + random() * 3;
    return {
      at: [(random() - 0.5) * 9, height / 2, (random() - 0.5) * 7],
      colour: piece % 2 === 0 ? char : "#4a4038",
      geometry: box(1 + random() * 2.5, height, 0.7 + random()),
    };
  });
}

export interface Collider {
  readonly r: number;
  readonly x: number;
  readonly z: number;
}

export interface Village {
  readonly colliders: readonly Collider[];
  readonly group: Group;
  // Where each standing work's door is (for people to stand by), by work index.
  readonly doors: ReadonlyMap<
    number,
    { readonly x: number; readonly z: number }
  >;
  tick(time: number): void;
}

const body = new MeshStandardMaterial({ roughness: 0.82, vertexColors: true });
const glowing = (colour: string, strength: number): MeshStandardMaterial =>
  new MeshStandardMaterial({
    color: "#000000",
    emissive: colour,
    emissiveIntensity: strength,
  });

export function createVillage(
  seed: number,
  cx: number,
  cy: number,
  place: Settlement,
  heightAt: (x: number, z: number) => number,
): Village {
  const group = new Group();
  const colliders: Collider[] = [];
  const doors = new Map<number, { readonly x: number; readonly z: number }>();
  const spinners: Object3D[] = [];
  const flames: { readonly base: number; readonly light: PointLight }[] = [];
  const lit = place.prosperity >= 55;
  works.forEach((work, index) => {
    const level = place.works[index] ?? 0;
    const built = place.built[index] ?? 0;
    if (level === 0 && built === 0) return;
    const spot = workSpot(seed, cx, cy, index);
    const holder = new Group();
    holder.position.set(spot.x, heightAt(spot.x, spot.z), spot.z);
    holder.rotation.y = -spot.angle - Math.PI / 2;
    const scale = 0.8 + Math.max(level, 1) * 0.12;
    const fallen = level < built;
    const mesh = new Mesh(
      model(fallen ? ruin(seed, index) : (shapes[work]?.(scale) ?? [])),
      body,
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    holder.add(mesh);
    if (!fallen && work === "mill") {
      const blades = [0, 1, 2, 3].map((blade): Part => ({
        colour: "#e8dcc0",
        geometry: box(1.1, 9 * scale, 0.12).translate(0, 4.8 * scale, 0),
        turn: [0, 0, (blade * Math.PI) / 2],
      }));
      const sails = new Mesh(model(blades), body);
      sails.position.set(0, 11 * scale, 4.8 * scale);
      sails.castShadow = true;
      spinners.push(sails);
      holder.add(sails);
    }
    if (
      !fallen &&
      (work === "forge" || work === "shrine" || work === "watch" || lit)
    ) {
      const colour =
        work === "forge"
          ? "#ff7a3d"
          : work === "shrine"
            ? "#f2c14e"
            : "#ffcf7a";
      const lamp = new Mesh(
        ball(work === "forge" ? 0.55 : 0.4),
        glowing(colour, work === "forge" ? 3.5 : 3),
      );
      lamp.position.set(
        work === "forge" ? 1.5 : 0,
        work === "watch" ? 14 * scale : work === "forge" ? 1.2 : 3.4 * scale,
        work === "forge" ? 3.7 * scale : 2.2,
      );
      const base = work === "forge" ? 18 : 8;
      const light = new PointLight(colour, base, 18, 2);
      light.position.copy(lamp.position);
      flames.push({ base, light });
      holder.add(lamp, light);
    }
    group.add(holder);
    colliders.push({
      r: work === "market" ? 8 : work === "watch" ? 3.2 : 6.2 * scale,
      x: spot.x,
      z: spot.z,
    });
    const door = 6.5 * scale + 2;
    doors.set(index, {
      x: spot.x - Math.cos(spot.angle) * door,
      z: spot.z - Math.sin(spot.angle) * door,
    });
  });
  const well = new Mesh(
    model([
      { at: [0, 0.5, 0], colour: stone, geometry: cylinder(1.4, 1.5, 1, 12) },
      { at: [-1.2, 1.3, 0], colour: timber, geometry: box(0.18, 2.6, 0.18) },
      { at: [1.2, 1.3, 0], colour: timber, geometry: box(0.18, 2.6, 0.18) },
      { at: [0, 2.2, 0], colour: timber, geometry: box(2.6, 0.14, 0.14) },
      {
        at: [0, 2.6, 0],
        colour: roofTile,
        geometry: roof(3, 0.9, 2.2),
        turn: [0, Math.PI / 2, 0],
      },
    ]),
    body,
  );
  well.position.y = heightAt(0, 0);
  well.castShadow = true;
  group.add(well);
  colliders.push({ r: 1.8, x: 0, z: 0 });
  return {
    colliders,
    doors,
    group,
    tick(time) {
      for (const sails of spinners) sails.rotation.z = time * 0.5;
      flames.forEach(({ base, light }, index) => {
        light.intensity =
          base *
          (0.85 +
            0.1 * Math.sin(time * 11 + index) +
            0.06 * Math.sin(time * 23 + index * 2));
      });
    },
  };
}
