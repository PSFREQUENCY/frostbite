import { Mesh, MeshStandardMaterial, Scene } from "three";

import { storming } from "../rules/day.ts";
import { risen } from "../rules/machine.ts";
import { type DayState } from "../rules/types.ts";
import {
  buildActor,
  buildForm,
  heightOf,
  heroCount,
  type Actor,
} from "./actor.ts";
import { buildAirdrop } from "./airdrop.ts";
import { buildBoards } from "./boards.ts";
import type { ClipKind } from "../script/clips.ts";
import { createRig } from "./camera.ts";
import { buildChasers } from "./chasers.ts";
import { clipPose } from "./clips.ts";
import { frameOf, opening } from "./cine.ts";
import { buildCity, metres } from "./city.ts";
import { moverOf } from "./bumps.ts";
import { buildCrowd, gatheringOf } from "./crowd.ts";
import { buildLight } from "./era.ts";
import { buildingAt, createClimber } from "./climbing.ts";
import { hillAt } from "./hill.ts";
import { airAt, hopAt } from "./hop.ts";
import { castFor, placeCast } from "./lead.ts";
import { wayOf } from "./poses.ts";
import { buildLine } from "./line.ts";
import { buildMoon } from "./moon.ts";
import { shaderTime, visionDepth } from "./models/shaders.ts";
import { createNewbie } from "./newbie.ts";
import { createPeople } from "./npcs.ts";
import { createIdle } from "../idle.ts";
import { questAt } from "../quest.ts";
import { createAfloat } from "./afloat.ts";
import { buildArrows } from "./arrows.ts";
import { shade } from "./shade.ts";
import { buildNorth } from "./north.ts";
import { buildRides } from "./rides.ts";
import { createRiding } from "./riding.ts";
import { buildSaucers } from "./saucers.ts";
import { buildWeatherFx } from "./weather-fx.ts";
import { createRing, ring } from "./ring.ts";
import { intentFor, roomFor } from "./shot.ts";
import type { Stage } from "./stage.ts";
import { buildStatue } from "./statues.ts";
import { statues } from "../rules/statues.ts";
import { buildTown, timeOf } from "./town.ts";
import { keepNear } from "./kit/kit.ts";
import { softBox } from "./kit/matte.ts";

// The whole island in 3D: the city and its era, the cast, the crowds, the rides, the chasers, the airdrop and the far north, with the camera
// rig choosing a shot for each moment. It reads a day and draws it; nothing here feeds back into the rules.
export interface WorldView {
  // A moment of a day; while a clip plays, the camera follows the clip instead.
  day(
    state: DayState,
    seconds: number,
    dt: number,
    closeUp: boolean,
    clip?: { readonly kind: ClipKind; readonly part: number } | null,
  ): void;
  // A hop on the spot (or on the move), for the screen only.
  jump(): void;
  opening(seconds: number): string | null;
  turntable(hero: number, locked: boolean, seconds: number, dt: number): void;
  // Writes the player's message on the hero's lantern.
  write(message: string): void;
  // The way the camera looks (radians from east toward south), which the stick's "up" means.
  yaw(): number;
}

export function createWorldView(stage: Stage): WorldView {
  const scene = new Scene();
  const light = buildLight();
  const city = buildCity();
  const boards = buildBoards();
  const line = buildLine();
  const north = buildNorth();
  const crowd = buildCrowd(stage.camera.position);
  const airdrop = buildAirdrop();
  const rides = buildRides();
  const statue = buildStatue();
  const town = buildTown();
  const riding = createRiding(rides, town);
  const saucers = buildSaucers();
  const skies = buildWeatherFx();
  const moon = buildMoon();
  // The statues come to life, one for each mask a hero can wear.
  const forms = statues.map((_, index) => buildForm(index));
  const cast: Actor[] = Array.from({ length: heroCount + 1 }, (_, hero) =>
    buildActor(hero),
  );
  const chasers = buildChasers();
  const shadow = new Mesh(
    softBox(0.6, 1.7, 0.4),
    new MeshStandardMaterial({ color: "#000000" }),
  );
  shadow.name = "locked";
  scene.add(
    light.root,
    city.root,
    boards.root,
    line.root,
    north.root,
    crowd.root,
    airdrop.root,
    rides.root,
    statue.root,
    town.root,
    moon.root,
    saucers.root,
    skies.root,
    shadow,
    ...cast.map(({ root }) => root),
    ...forms.map(({ root }) => root),
    ...chasers.actors.map(({ root }) => root),
  );
  shade(scene);
  const past = createNewbie(scene);
  const people = createPeople(scene, cast, forms);
  const spinRing = createRing(cast, shadow);
  // The camera keeps out of buildings, but over a roof lower than the hero it is in open sky (`climbing.ts`).
  let above = 0;
  const rig = createRig(
    buildingAt(() => above),
    hillAt,
  );
  const towers = city.root.getObjectByName("towers");
  const crowns = town.root.getObjectByName("crowns");
  const climber = createClimber();
  const afloat = createAfloat();
  const idle = createIdle();
  const arrows = buildArrows();
  scene.add(arrows.root);
  let heading = Math.PI / 2;
  let era = 0;
  let clock = 0;
  let jumped = -9;
  let open = 0.5;
  let sampled = -1;
  const hideAll = (): void => {
    for (const { root } of [...cast, ...forms]) root.visible = false;
    chasers.hide();
    rides.show("foot", 0, 0, 0, 0, 0);
    shadow.visible = false;
    arrows.root.visible = false;
    crowd.show(null, 0);
    airdrop.fall(false, 0, 0, 0, 0);
    past.hide();
    people.hide();
    moon.wear(null, 0);
    city.root.visible = true;
    town.root.visible = true;
  };
  const grown = (part: number): void => {
    for (const rising of [towers, crowns])
      if (rising !== undefined)
        rising.scale.y = Math.max(0.02, Math.min(1, part));
  };
  const setEra = (day: number): void => {
    if (day === era) return;
    era = day;
    boards.era(day);
  };
  const show = (seconds: number): void => {
    shaderTime.value = seconds;
    line.run(seconds);
    rig.apply(stage.camera);
    keepNear(stage.camera.position.x, stage.camera.position.z);
    stage.draw(scene);
  };
  return {
    day(state, seconds, dt, closeUp, clip = null) {
      hideAll();
      grown(1);
      setEra(state.day);
      if (state.dir >= 0) heading = (state.dir * Math.PI) / 8;
      // Up a wall the hero faces it and the height eases a storey at a time (`climbing.ts`).
      const held = climber.follow(
        state,
        metres(state.x),
        metres(state.z),
        heading,
        dt,
      );
      // Down on the street the hero goes round what stands there, and off the shore is let down into the sea (`afloat.ts`).
      const { wet, ...feet } = afloat.at(state, held, dt);
      const at = { ...held, ...feet };
      above = at.y;
      const { along, dark } = timeOf(state.tick);
      clock = seconds;
      light.set(
        scene,
        state.day,
        state.gate > 0 && state.z < -7_000,
        seconds,
        at.x,
        at.z,
        along,
        dark,
        moon.on(at.x, at.z),
      );
      city.night(dark);
      skies.show(state.weather, at.x, at.z, seconds, scene);
      town.show(
        state,
        at.x,
        at.z,
        heading,
        seconds,
        dt,
        riding.track(state, seconds),
      );
      city.mark(state, seconds);
      north.show(state.gate > 0, seconds);
      const mover = moverOf(state, at.x, at.z, heading);
      crowd.show(gatheringOf(state), seconds, mover, state.frozen);
      airdrop.fall(
        storming(state),
        seconds,
        at.x,
        at.z,
        [0, 0.4, 0.6, 0.9][state.tools] ?? 0,
      );
      statue.pose(risen(state), seconds, dt);
      visionDepth.value +=
        ((state.looking ? 1 : 0) - visionDepth.value) * Math.min(1, dt * 4);
      const face = past.show(state, at, seconds, dt);
      // On the moon: a helmet, a black sky, and jumps that hang in the air.
      const up = moon.on(at.x, at.z);
      const since = up ? (seconds - jumped) / 1.8 : seconds - jumped;
      const lead = placeCast(castFor(cast, forms, state), state, at, {
        air: at.hold === null && !wet ? airAt(since) : -1,
        dt,
        hop: at.hold === null && !wet ? hopAt(since) * (up ? 2.4 : 1) : 0,
        seconds,
        way: wet ? "swim" : wayOf(state.gait, at.hold),
      });
      moon.wear(up ? (lead ?? null) : null, heightOf(state.hero));
      city.root.visible = !up;
      town.root.visible = !up;
      moon.show(at.x, at.z, seconds, state.tick);
      saucers.show(state, seconds, up);
      people.show(state, at, seconds, dt);
      arrows.show(at, questAt(state), idle.step(state, dt), seconds);
      // A ride taken from the kerb keeps its colour, and a car its broken window; a door swings as the hero gets in or out.
      riding.show(state, at, Math.PI / 2 - heading, seconds);
      chasers.show(state, at, seconds, dt);
      // How open the ground is round the hero, looked at a few times a second.
      if (Math.abs(seconds - sampled) > 0.3) {
        sampled = seconds;
        open += (rig.openness(at.x, at.z) - open) * 0.5;
      }
      const room = roomFor(state, open);
      const rising = town.lantern(seconds);
      if (clip !== null) rig.set(clipPose(clip.kind, at, clip.part));
      else if (rising === null) {
        const moving = state.dir >= 0 && state.talk === null;
        rig.aim(intentFor(state, closeUp), face ?? at, dt, moving, room);
      } else {
        const [x, y, z] = rising;
        rig.aim("follow", { heading, x, y: y - 1.6, z }, dt, false, room);
      }
      show(seconds);
    },
    jump() {
      jumped = clock;
    },
    opening(seconds) {
      const frame = frameOf(opening, seconds);
      if (frame === null) return null;
      hideAll();
      setEra(1);
      light.set(scene, 1, false, seconds, 180, 180);
      city.mark(null, seconds);
      city.night(0);
      town.idle(seconds);
      crowd.show("riot", seconds);
      grown(frame.index === 0 ? 0 : frame.index === 1 ? frame.part : 1);
      rig.cut(frame.pose);
      show(seconds);
      return frame.caption;
    },
    turntable(hero, locked, seconds, dt) {
      hideAll();
      grown(1);
      setEra(1);
      light.set(scene, 1, false, seconds, ring.x, ring.z);
      city.mark(null, seconds);
      city.night(0);
      town.idle(seconds);
      rig.cut(spinRing(hero, locked, seconds, dt));
      show(seconds);
    },
    write: (message) => town.write(message),
    yaw: () => rig.yaw(),
  };
}
