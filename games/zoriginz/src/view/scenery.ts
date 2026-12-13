import { Scene, Vector3, type WebGLRenderer } from "three";

import { here } from "../rules/settlements.ts";
import type { World } from "../rules/types.ts";
import type { SceneModel } from "../screen/scene.ts";
import { createArchon3d, type Archon3d } from "./archon3d.ts";
import { createPeaks, type Peaks } from "./peaks.ts";
import type { Building, Spire } from "./pick.ts";
import { createSky, type Sky } from "./sky.ts";
import { chunkSize, half, spireHeight, spireRadius } from "./space.ts";
import { createTerrain, type Terrain } from "./terrain.ts";
import { createTunnel } from "./tunnel.ts";
import { createVillage, type Village } from "./village.ts";
import type { Walker } from "./walker.ts";

// The scene's lasting things, kept in step with the chronicle: the land and spires of its seed, the chunk the wanderer is in (the scene
// is centred on it, and moves under the wanderer when they travel), the place's works as they stand, rise and fall, the Archon, and the
// sky of the season or the Archon's light.
export interface Scenery {
  readonly archon: () => Archon3d;
  // How far along a line from `from` to `to` (0 to 1) it can go before a wall or the land is in the way.
  blocked(from: Vector3, to: Vector3): number;
  buildings(): Building[];
  readonly chunk: () => { readonly x: number; readonly y: number };
  readonly ground: (x: number, z: number) => number;
  readonly sky: Sky;
  // The peaks' spires where they stand, for a tap on one.
  spires(): Spire[];
  // On a summit the spire's crown of light gives way to its Archon; elsewhere every crown shines.
  summit(peak: number | null): void;
  // Brings everything up to the state; answers whether the wanderer has just come into a place.
  sync(
    state: World,
    model: SceneModel,
    renderer: WebGLRenderer,
    walker: Walker,
  ): boolean;
  readonly terrain: () => Terrain | null;
  readonly village: () => Village | null;
}

export function createScenery(scene: Scene): Scenery {
  const sky = createSky(scene);
  let built: {
    readonly peaks: Peaks;
    readonly seed: number;
    readonly terrain: Terrain;
  } | null = null;
  let archon = createArchon3d(0);
  let village: Village | null = null;
  let villageKey = "";
  let skyKey = "";
  let chunk = { x: 0, y: 0 };
  const ground = (x: number, z: number): number =>
    built?.terrain.heightAt(x, z) ?? 0;
  return {
    archon: () => archon,
    blocked(from, to) {
      let reach = 1;
      const along = to.clone().sub(from);
      const flat = along.clone().setY(0);
      for (const wall of village?.colliders ?? []) {
        const t = Math.max(
          0,
          Math.min(
            1,
            new Vector3(wall.x - from.x, 0, wall.z - from.z).dot(flat) /
              Math.max(1e-6, flat.lengthSq()),
          ),
        );
        const p = from.clone().addScaledVector(along, t);
        if (
          Math.hypot(p.x - wall.x, p.z - wall.z) < wall.r &&
          p.y < ground(wall.x, wall.z) + 7
        )
          reach = Math.min(reach, t);
      }
      for (let step = 1; step <= 8; step += 1) {
        const p = from.clone().lerp(to, step / 8);
        if (p.y < ground(p.x, p.z) + 0.3)
          return Math.min(reach, (step - 1) / 8);
      }
      return reach;
    },
    buildings: () =>
      [...(village?.doors ?? new Map<number, { x: number; z: number }>())].map(
        ([index, door]) => ({
          index,
          r: 5.5,
          top: ground(door.x, door.z) + 8,
          x: door.x * 1.12,
          z: door.z * 1.12,
        }),
      ),
    chunk: () => chunk,
    ground,
    sky,
    spires: () =>
      (built?.peaks.spires ?? []).map((spire, peak) => ({
        height: spireHeight,
        peak,
        position: spire.position,
        radius: spireRadius,
      })),
    summit(peak) {
      built?.peaks.spires.forEach((spire, index) => {
        for (const part of spire.children.slice(2))
          part.visible = index !== peak;
      });
    },
    sync(state, model, renderer, walker) {
      let arrived = false;
      if (built === null || built.seed !== state.seed) {
        built?.terrain.group.removeFromParent();
        built?.peaks.group.removeFromParent();
        archon.group.removeFromParent();
        archon = createArchon3d(state.seed);
        const peaks = createPeaks(state.seed);
        scene.add(peaks.group, archon.group);
        built = {
          peaks,
          seed: state.seed,
          terrain: createTerrain(scene, state.seed),
        };
        villageKey = "";
        chunk = { x: state.x, y: state.y };
        walker.set(0, 8, Math.PI);
      }
      if (state.x !== chunk.x || state.y !== chunk.y) {
        walker.rebase(
          (state.x - chunk.x) * chunkSize,
          (state.y - chunk.y) * chunkSize,
        );
        walker.set(
          Math.max(-half + 3, Math.min(half - 3, walker.position.x)),
          Math.max(-half + 3, Math.min(half - 3, walker.position.z)),
        );
        chunk = { x: state.x, y: state.y };
        arrived = here(state) !== undefined;
      }
      built.peaks.place(chunk.x, chunk.y);
      const place = here(state);
      const key =
        place === undefined
          ? ""
          : [
              chunk.x,
              chunk.y,
              place.works,
              place.built,
              place.ruins,
              place.scars,
              place.prosperity >= 55,
              place.tunnel,
            ].join("|");
      if (key !== villageKey) {
        village?.group.removeFromParent();
        village =
          place === undefined
            ? null
            : createVillage(state.seed, chunk.x, chunk.y, place, ground);
        if (village !== null) {
          village.group.add(
            createTunnel(place?.tunnel ?? 0, village.doors, ground),
          );
          scene.add(village.group);
        }
        villageKey = key;
      }
      const season = Math.floor((state.week % 52) / 13);
      const look = {
        bottom: model.sky.bottom,
        clouds: model.weather === "clear" ? 0.3 : 0.75,
        mist: model.sky.mist,
        sunHeight: 0.18 + season * 0.08,
        top: model.sky.top,
      };
      const lookKey = JSON.stringify(look);
      if (lookKey !== skyKey) {
        sky.set(look, renderer);
        skyKey = lookKey;
      }
      return arrived;
    },
    terrain: () => built?.terrain ?? null,
    village: () => village,
  };
}
