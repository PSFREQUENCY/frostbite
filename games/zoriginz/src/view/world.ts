import { Scene, Vector2, Vector3 } from "three";

import { here } from "../rules/settlements.ts";
import type { World } from "../rules/types.ts";
import type { Hit } from "../screen/hit.ts";
import type { SceneModel } from "../screen/scene.ts";
import { createBody, type Body } from "./body/build.ts";
import { wandererLook } from "./body/look.ts";
import { createAnimator, type Animator } from "./body/motion.ts";
import { createRig } from "./camera/rig.ts";
import { createCrowd } from "./crowd.ts";
import {
  intentFor,
  placeWanderer,
  poseOfDeed,
  type Cues,
  type Hands,
} from "./director3d.ts";
import { windUniform } from "./flora.ts";
import { pick } from "./pick.ts";
import { revealTunnels } from "./tunnel.ts";
import { createScenery } from "./scenery.ts";
import { createStage, type StageOptions } from "./stage.ts";
import { createWalker } from "./walker.ts";
import { createWeather } from "./weather.ts";

export type { Cues, Hands } from "./director3d.ts";

// The chronicle in three dimensions: the land streaming round the wanderer, the Archon spires on the horizon, the place's works and its
// people living, the wanderer walking where the hands send them, the weather, the sky, and the camera that keeps it all in frame. It
// only shows: the rules decide, and nothing here feeds back into them except a walk over a chunk's edge, which the page turns into a
// choice the rules may refuse.
export interface WorldView {
  crossing(): number | null;
  draw(
    state: World,
    model: SceneModel,
    selected: number | null,
    cues: Cues,
    hands: Hands,
    time: number,
  ): void;
  hit(
    x: number,
    y: number,
  ): { readonly hit: Hit; readonly point: Vector3 | null };
  // Puts the wanderer back inside their chunk (the rules refused the way out).
  hold(): void;
  orbit(yaw: number, pitch: number): void;
  // The scene model with the wanderer and the chosen soul where they are on the screen, for rings to open by them.
  screenOf(model: SceneModel, selected: number | null): SceneModel;
  walkTo(point: Vector3): void;
  zoom(by: number): void;
}

export function createWorldView(
  canvas: HTMLCanvasElement,
  options: StageOptions = {},
): WorldView | null {
  const stage = createStage(canvas, options);
  if (stage === null) return null;
  const scene = new Scene();
  const rig = createRig(16 / 9);
  const walker = createWalker();
  const crowd = createCrowd();
  const weather = createWeather();
  const scenery = createScenery(scene);
  scene.add(crowd.group, weather.points);
  let wanderer: {
    readonly animator: Animator;
    readonly body: Body;
    readonly generation: number;
  } | null = null;
  let last = -1;
  let arrival = -99;
  let walkedTo = -1;
  const ground = scenery.ground;
  const project = (p: Vector3): { readonly x: number; readonly y: number } => {
    const v = p.clone().project(rig.camera);
    return { x: (v.x + 1) * 800, y: (1 - v.y) * 450 };
  };
  return {
    crossing: () => walker.crossing(),
    draw(state, model, selected, cues, hands, time) {
      const dt = last < 0 ? 1 / 60 : Math.min(0.1, Math.max(0, time - last));
      last = time;
      if (scenery.sync(state, model, stage.renderer, walker)) arrival = time;
      scenery.summit(model.mode === "summit" ? state.climb.peak : null);
      const village = scenery.village();
      const chunk = scenery.chunk();
      const place = here(state);
      crowd.sync(
        state.seed,
        place,
        state.week,
        village?.doors ?? new Map(),
        chunk.x,
        chunk.y,
      );
      if (
        wanderer === null ||
        wanderer.generation !== state.wanderer.generation
      ) {
        wanderer?.body.dispose();
        const body = createBody(
          wandererLook(state.seed, state.wanderer.generation),
          state.seed,
          1_000_000 + state.wanderer.generation,
        );
        body.detail(true);
        scene.add(body.group);
        wanderer = {
          animator: createAnimator(body, 17),
          body,
          generation: state.wanderer.generation,
        };
      }
      const season = Math.floor((state.week % 52) / 13);
      // Where the wanderer is and what they do: walking freely, on a ledge of a climb, or before the Archon at a summit.
      const soul = crowd.souls().find((one) => one.id === selected);
      if (selected !== walkedTo) {
        walkedTo = selected ?? -1;
        if (soul !== undefined) walker.walkTo(soul.position, 1.5);
        const door =
          selected !== null && selected < 0
            ? village?.doors.get(-selected - 1)
            : undefined;
        if (door !== undefined)
          walker.walkTo(new Vector3(door.x * 0.82, 0, door.z * 0.82), 0.6);
      }
      const placed = placeWanderer(
        state,
        model,
        walker,
        hands,
        rig.camera,
        dt,
        ground,
        village?.colliders ?? [],
        chunk,
      );
      const deedPose =
        cues.deed !== null && time - cues.deed.at < 2.6
          ? poseOfDeed(cues.deed.verb)
          : null;
      wanderer.animator.update({
        dt,
        ground: placed.feetOn ?? ground,
        heading: placed.heading,
        look:
          soul !== undefined
            ? soul.position.clone().add(new Vector3(0, 1.5, 0))
            : placed.look,
        mood: "calm",
        pose: deedPose ?? placed.pose,
        position: placed.position,
        speaking: cues.speaking && soul === undefined,
      });
      const reaction =
        cues.deed !== null && cues.deed.target >= 0
          ? { id: cues.deed.target, pose: null, until: cues.deed.at + 3 }
          : null;
      crowd.update(
        dt,
        time,
        { camera: rig.camera.position, wanderer: placed.position },
        selected,
        reaction,
        cues.speaking,
        ground,
      );
      scenery
        .archon()
        .update(
          dt,
          time,
          model.mode === "summit" ? model.archon : -1,
          model.mode === "summit" ? "protect" : null,
          placed.position,
          placed.plateau,
          cues.speaking,
        );
      const intent = intentFor(
        model,
        placed,
        soul,
        crowd.souls(),
        cues,
        arrival,
        time,
        village !== null,
      );
      rig.update(
        dt,
        {
          heading: placed.heading,
          position: placed.position,
          speed: wanderer.animator.speed(),
        },
        intent,
        time,
        (from, to) => scenery.blocked(from, to),
        ground,
      );
      scenery.terrain()?.update(chunk.x, chunk.y, placed.heading, season);
      scenery.sky.follow(rig.camera.position.x, 0, rig.camera.position.z);
      scenery.sky.tick(time);
      village?.tick(time);
      windUniform.value = time;
      const since = time - cues.dug;
      revealTunnels(
        since < 0 || since > 7
          ? 0
          : Math.min(1, since / 1.2, (7 - since) / 1.5),
      );
      weather.update(model.weather, time, rig.camera.position);
      const focus = rig.focus();
      const seen = focus.point.clone().project(rig.camera);
      stage.focus.focus.value.set((seen.x + 1) / 2, (seen.y + 1) / 2);
      stage.focus.focusDepth.value = rig.camera.position.distanceTo(
        focus.point,
      );
      stage.focus.focusRange.value = focus.range;
      const mist = model.sky.mist.replace("#", "");
      stage.focus.mist.value.set(
        Number.parseInt(mist.slice(0, 2), 16) / 255,
        Number.parseInt(mist.slice(2, 4), 16) / 255,
        Number.parseInt(mist.slice(4, 6), 16) / 255,
      );
      stage.focus.aura.value = model.archon >= 0 ? model.archon + 1 : 0;
      stage.focus.time.value = time;
      stage.draw(scene, rig.camera, rig.fov());
    },
    hit(x, y) {
      const people = crowd.souls().map((one) => ({
        height: one.body.look.age === "child" ? 1.25 : 1.8,
        id: one.id,
        position: one.position,
      }));
      return pick(
        rig.camera,
        new Vector2(x / 800 - 1, 1 - y / 450),
        people,
        scenery.buildings(),
        ground,
        scenery.spires(),
      );
    },
    hold() {
      walker.set(walker.position.x, walker.position.z);
    },
    orbit: (yaw, pitch) => rig.orbit(yaw, pitch),
    screenOf(model, selected) {
      const head = walker.position.clone().add(new Vector3(0, 1.9, 0));
      const soul = crowd.souls().find((one) => one.id === selected);
      const door =
        selected !== null && selected < 0
          ? scenery.village()?.doors.get(-selected - 1)
          : undefined;
      const focus =
        soul !== undefined
          ? soul.position.clone().add(new Vector3(0, 1.9, 0))
          : door !== undefined
            ? new Vector3(door.x, ground(door.x, door.z) + 6, door.z)
            : head;
      return { ...model, focus: project(focus), wanderer: project(head) };
    },
    walkTo: (point) => walker.walkTo(point),
    zoom: (by) => rig.zoom(by),
  };
}
