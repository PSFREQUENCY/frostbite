import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from "three";

import { watcherAt } from "../rules/mystery.ts";
import { beatOf } from "../rules/story.ts";
import type { DayState } from "../rules/types.ts";
import { buildBlocks } from "./blocks.ts";
import { buildPavements, buildRoads } from "./ground/ground.ts";
import { earthen } from "./ground/earth.ts";
import { buildSea } from "./ground/sea.ts";
import { buildPark } from "./ground/grass.ts";
import { one } from "./kit/kit.ts";
import { holoChart } from "./prints.ts";
import { buildMoonTower } from "./moon-tower.ts";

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
  const face = earthen("dust");
  face.color.set("#f3e3b0");
  face.emissive.set("#ffcf5a");
  face.emissiveIntensity = 0.35;
  const moon = new Mesh(new SphereGeometry(7, 48, 32), face);
  // Its craters, set into it all round.
  for (let k = 0; k < 22; k += 1) {
    const up = 1 - ((k + 0.5) / 22) * 2;
    const flat = Math.sqrt(1 - up * up);
    const way = new Vector3(
      Math.cos(k * 2.4) * flat,
      up,
      Math.sin(k * 2.4) * flat,
    );
    const crater = one("crater");
    crater.position.copy(way).multiplyScalar(6.93);
    crater.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), way);
    crater.scale.setScalar(0.5 + ((k * 7) % 5) * 0.28);
    moon.add(crater);
  }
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
  const statue = one("founder");
  statue.position.set(186, 0, 186);
  root.add(tower, moon, statue);
}

export function buildCity(): City {
  const root = new Group();
  root.name = "city";
  const sea = buildSea();
  // The Old Floe is a park: grass where the other boroughs build.
  for (const [x, z, trees] of [
    [269, 29, 9],
    [331, 29, 0],
    [269, 91, 8],
  ] as const)
    root.add(
      buildPark({
        ...(trees === 8 ? { pond: [6, 5, 9] as const } : {}),
        round: false,
        size: 42,
        trees,
        x,
        z,
      }),
    );
  root.add(buildRoads(), buildPavements(), sea);
  const blocks = buildBlocks(root);
  landmarks(root);
  const beacon = new Mesh(
    new CylinderGeometry(0.8, 0.8, 30, 16, 1, true),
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
    new CylinderGeometry(1.2, 1.2, 0.1, 16),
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
      const beat = day === null || day.talk !== null ? null : beatOf(day);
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
