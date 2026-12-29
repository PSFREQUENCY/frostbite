import { Scene } from "three";

import { risen } from "../rules/machine.ts";
import { type DayState } from "../rules/types.ts";
import {
  buildActor,
  buildForm,
  crownOf,
  heroCount,
  type Actor,
} from "./actor.ts";
import { buildAirdrop } from "./airdrop.ts";
import { buildBoards } from "./boards.ts";
import type { ClipKind } from "../script/clips.ts";
import { isScene, shotAt } from "../script/scenes.ts";
import { createRig } from "./camera.ts";
import { buildChasers } from "./chasers.ts";
import { createDirector } from "./director.ts";
import { moodOf } from "./fans.ts";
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
import { createPortrait, type Portrait } from "./portrait.ts";
import { buildRides } from "./rides.ts";
import { createWheels } from "./wheels.ts";
import { buildSaucers } from "./saucers.ts";
import { buildWeatherFx } from "./weather-fx.ts";
import { buildFlats } from "./flats.ts";
import { buildShadow, createRing, ring } from "./ring.ts";
import { cheersIn, hush, sashAt, staged } from "./scenes.ts";
import { createFacing, intentFor, roomFor } from "./shot.ts";
import type { Stage } from "./stage.ts";
import { buildStatue } from "./statues.ts";
import { statues } from "../rules/statues.ts";
import { buildTown, timeOf } from "./town.ts";
import { keepNear } from "./kit/kit.ts";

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
  jump(): void; // a hop, for the screen only
  opening(seconds: number): string | null;
  readonly portrait: Portrait;
  turntable(hero: number, locked: boolean, seconds: number, dt: number): void;
  write(message: string): void;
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
  const riding = createWheels(rides, town, rides.root);
  const director = createDirector();
  const saucers = buildSaucers();
  const skies = buildWeatherFx();
  const moon = buildMoon();
  const forms = statues.map((_, index) => buildForm(index));
  const cast: Actor[] = Array.from({ length: heroCount + 1 }, (_, hero) =>
    buildActor(hero),
  );
  const chasers = buildChasers();
  const shadow = buildShadow();
  const flats = buildFlats();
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
    flats.root,
    shadow,
    director.light,
    ...[...cast, ...forms, ...chasers.actors].map(({ root }) => root),
  );
  shade(scene);
  const past = createNewbie(scene);
  const people = createPeople(scene, cast, forms);
  const spinRing = createRing(cast, shadow);
  let above = 0;
  const rig = createRig(
    buildingAt(() => above),
    hillAt,
  );
  const growing = ["towers", "crowns"].flatMap(
    (name) => scene.getObjectByName(name) ?? [],
  );
  const climber = createClimber();
  const afloat = createAfloat();
  const idle = createIdle();
  const arrows = buildArrows();
  scene.add(arrows.root);
  const facing = createFacing();
  let [clock, jumped, open, sampled, era] = [0, -9, 0.5, -1, 0];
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
    flats.show(null);
    city.root.visible = true;
    town.root.visible = true;
  };
  const grown = (part: number): void => {
    for (const rising of growing)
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
  // The town between days, seen from a place in it.
  const idleAt = (seconds: number, x: number, z: number): void => {
    hideAll();
    setEra(1);
    light.set(scene, 1, false, seconds, x, z);
    city.mark(null, seconds);
    city.night(0);
    town.idle(seconds);
  };
  return {
    day(real, seconds, dt, closeUp, clip = null) {
      // In a scene everyone is where the scene has them.
      const scened = clip !== null && isScene(clip.kind) ? clip.kind : null;
      const part = clip?.part ?? 0;
      const state = scened === null ? real : staged(real, scened, part);
      hideAll();
      grown(1);
      setEra(state.day);
      const heading = facing(state);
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
      clock = seconds;
      const { along, dark } = timeOf(state.tick);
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
      const drawn = riding.track(state, at, seconds, dt);
      const on = riding.where(state, at);
      // The shot first, for everyone to keep out of.
      const shot = director.shoot(real, state, on, clip, seconds);
      const cut = scened === null ? 0 : shotAt(scened, part).index;
      const mood = moodOf(state, scened, cut);
      town.show(state, at.x, at.z, heading, seconds, dt, drawn);
      city.mark(state, seconds);
      north.show(state.gate > 0, seconds);
      const mover = moverOf(state, at.x, at.z, heading);
      crowd.show(gatheringOf(state), seconds, mover, state.frozen, mood);
      airdrop.over(state, at, seconds);
      statue.pose(risen(state), seconds, dt);
      visionDepth.value +=
        ((state.looking ? 1 : 0) - visionDepth.value) * Math.min(1, dt * 4);
      const face = past.show(state, at, seconds, dt);
      const up = moon.on(at.x, at.z);
      const since = up ? (seconds - jumped) / 1.8 : seconds - jumped;
      const lead = placeCast(castFor(cast, forms, state), state, on, {
        boarding: riding.boarding(state, at, seconds),
        gone: riding.gone(),
        handle: riding.handle(state, at, seconds),
        air: at.hold === null && !wet ? airAt(since) : -1,
        cheer: cheersIn(scened, cut),
        dt,
        hop: at.hold === null && !wet ? hopAt(since) * (up ? 2.4 : 1) : 0,
        seconds,
        skate: riding.skate(state, on, seconds, dt),
        way: wet ? "swim" : wayOf(state.gait, at.hold),
      });
      moon.wear(up ? (lead ?? null) : null, crownOf(state.hero));
      city.root.visible = !up;
      town.root.visible = !up;
      moon.show(at.x, at.z, seconds, state.tick);
      saucers.show(state, seconds, up);
      people.show(state, at, seconds, dt, mood);
      arrows.show(at, questAt(state), idle.step(state, dt), seconds);
      riding.show(state, at, seconds);
      chasers.show(state, at, seconds, dt, scened === null);
      if (Math.abs(seconds - sampled) > 0.3) {
        sampled = seconds;
        open += (rig.openness(at.x, at.z) - open) * 0.5;
      }
      hush(scene, scened);
      const room = roomFor(state, open);
      const rising = town.lantern(seconds);
      flats.show(state, scened === "climb-in" ? sashAt(part) : 0);
      if (shot !== null) rig.set(shot);
      else if (rising === null) {
        const going = at.hold !== null || (state.dir >= 0 && !state.talk);
        rig.aim(
          intentFor(state, closeUp),
          face ?? riding.seen(on),
          dt,
          going,
          room,
        );
      } else {
        const [x, y, z] = rising;
        rig.aim("follow", { heading, x, y: y - 1.6, z }, dt, false, room);
      }
      show(seconds);
    },
    jump() {
      jumped = clock;
      riding.jump();
    },
    opening(seconds) {
      const frame = frameOf(opening, seconds);
      if (frame === null) return null;
      idleAt(seconds, 180, 180);
      crowd.show("riot", seconds);
      grown(frame.index === 0 ? 0 : frame.index === 1 ? frame.part : 1);
      rig.cut(frame.pose);
      show(seconds);
      return frame.caption;
    },
    portrait: createPortrait(stage, cast),
    turntable(hero, locked, seconds, dt) {
      idleAt(seconds, ring.x, ring.z);
      grown(1);
      rig.cut(spinRing(hero, locked, seconds, dt));
      show(seconds);
    },
    write: (message) => town.write(message),
    yaw: () => rig.yaw(),
  };
}
