import {
  AdditiveBlending,
  CapsuleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  MeshToonMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three";

import { island } from "../rules/constants.ts";
import { watcherAt } from "../rules/mystery.ts";
import { beatOf } from "../rules/story.ts";
import type { DayState } from "../rules/types.ts";
import { buildBlocks } from "./blocks.ts";
import { groundGrain, holoChart, streets } from "./prints.ts";
import { skins } from "./glass.ts";
import { buildMoonTower } from "./moon-tower.ts";
import { toonSteps } from "./textures.ts";

// Nakasato, built in code from the same numbers the rules walk on: the island and the sea, the buildings of every borough, Moon Tower
// and the screens of Ticker Square with the hooded mirror statue, the gold beacon over the day's story beat, and the watcher's
// footprints only by frost vision.
export const metres = (centimetres: number): number => centimetres / 100;

export interface City {
  // Shows where the story's beat is, and the watcher by frost vision (the places themselves are their people and things: `npcs.ts`,
  // `things.ts`, `beat-scenes.ts`).
  mark(day: DayState | null, seconds: number): void;
  // How dark it is (0 day, 1 night): windows and signs light up.
  night(part: number): void;
  readonly root: Group;
}

function landmarks(root: Group): void {
  // Moon Tower rises from ADOR's flat roof (14 metres up), so the mall's atrium below stays open (`moon-tower.ts`).
  const tower = buildMoonTower();
  tower.position.set(210, 14.3 + 68, 150);
  const moon = new Mesh(
    new SphereGeometry(7, 16, 12),
    new MeshStandardMaterial({
      color: "#fff3b0",
      emissive: "#ffd166",
      emissiveIntensity: 1,
    }),
  );
  moon.position.set(210, 156, 150);
  // Ticker Square's screens are holograms hanging in the air over the crossing: a price chart in light, seen through.
  const chart = holoChart();
  const screens = new MeshBasicMaterial({
    blending: AdditiveBlending,
    color: chart === null ? "#22c55e" : "#ffffff",
    depthWrite: false,
    map: chart,
    opacity: 0.9,
    side: DoubleSide,
    transparent: true,
  });
  for (const [x, z, turn] of [
    [169, 168, 0],
    [191, 168, 0],
    [169, 192, Math.PI],
    [191, 192, Math.PI],
  ] as const) {
    const screen = new Mesh(new PlaneGeometry(14, 8), screens);
    screen.name = "ticker";
    screen.position.set(x, 22, z);
    screen.rotation.y = turn;
    root.add(screen);
  }
  const bronze = new MeshStandardMaterial({
    color: "#8a6a3a",
    metalness: 0.8,
    roughness: 0.35,
  });
  const figure = new Mesh(new CapsuleGeometry(0.9, 2.2, 4, 10), bronze);
  figure.position.set(186, 2.6, 186);
  const face = new Mesh(
    new SphereGeometry(0.7, 16, 12),
    new MeshStandardMaterial({
      color: "#ffffff",
      metalness: 1,
      roughness: 0.05,
    }),
  );
  face.name = "mirror-face";
  face.position.set(186, 4.6, 186.3);
  const plinth = new Mesh(
    new CylinderGeometry(1.6, 1.8, 1, 10),
    new MeshStandardMaterial({ color: "#3a3f47" }),
  );
  plinth.position.set(186, 0.5, 186);
  root.add(tower, moon, figure, face, plinth);
}

export function buildCity(): City {
  const root = new Group();
  root.name = "city";
  const size = metres(island);
  const paving = streets();
  if (paving !== null) paving.repeat.set(3, 3);
  // The grain, a metre and a half to a tile.
  const grain = groundGrain();
  if (grain !== null) grain.repeat.set(size / 1.5, size / 1.5);
  const ground = new Mesh(
    new PlaneGeometry(size, size),
    new MeshStandardMaterial({
      bumpMap: grain,
      bumpScale: 0.5,
      color: "#ffffff",
      map: paving,
      roughness: 0.92,
    }),
  );
  ground.name = "ground";
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(size / 2, 0, size / 2);
  ground.receiveShadow = true;
  const sea = new Mesh(
    new PlaneGeometry(size * 4, size * 4),
    new MeshStandardMaterial({
      color: "#0a2a44",
      envMap: skins().sky,
      envMapIntensity: 0.8,
      metalness: 0.6,
      roughness: 0.12,
    }),
  );
  sea.name = "sea";
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(size / 2, -0.6, size / 2);
  // The Old Floe is a park: grass where the other boroughs build.
  const grass = new MeshToonMaterial({
    color: "#4f9d5d",
    gradientMap: toonSteps,
  });
  for (const [x, z] of [
    [269, 29],
    [331, 29],
    [269, 91],
  ] as const) {
    const lawn = new Mesh(new PlaneGeometry(42, 42), grass);
    lawn.name = "lawn";
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(x, 0.02, z);
    root.add(lawn);
  }
  root.add(ground, sea);
  const blocks = buildBlocks(root);
  landmarks(root);
  const beacon = new Mesh(
    new CylinderGeometry(0.8, 0.8, 30, 12, 1, true),
    new MeshStandardMaterial({
      color: "#ffb000",
      emissive: "#ffb000",
      emissiveIntensity: 1,
      opacity: 0.4,
      transparent: true,
    }),
  );
  beacon.name = "beat";
  const steps = new Mesh(
    new CylinderGeometry(1.2, 1.2, 0.1, 12),
    new MeshStandardMaterial({
      color: "#c9b6ff",
      emissive: "#c9b6ff",
      emissiveIntensity: 0.8,
    }),
  );
  steps.name = "watcher";
  root.add(beacon, steps);
  return {
    mark(day, seconds) {
      const beat = day === null ? null : beatOf(day);
      beacon.visible = beat !== null;
      if (beat !== null) {
        beacon.position.set(metres(beat.at.x), 15, metres(beat.at.z));
        beacon.scale.setScalar(1 + 0.15 * Math.sin(seconds * 3));
      }
      steps.visible =
        day !== null && day.looking && !day.done.includes("watcher");
      if (day !== null && steps.visible) {
        const at = watcherAt(day.seed, day.day);
        steps.position.set(metres(at.x), 0.05, metres(at.z));
      }
    },
    night: (part) => blocks.night(part),
    root,
  };
}
