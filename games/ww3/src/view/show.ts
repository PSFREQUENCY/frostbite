import { AmbientLight, Color, DirectionalLight, FogExp2, Group, HemisphereLight, Scene, SpotLight, Vector3, type PerspectiveCamera } from "three";

import { roster, type Wrestler } from "../roster/index.ts";
import { parseLook } from "../roster/looks.ts";
import { event, mode, type MatchState } from "../rules/match/types.ts";
import { shownOf, yawOf } from "./acts.ts";
import { createCrowd, type Crowd } from "./arena/crowd.ts";
import { createHall, type Hall } from "./arena/hall.ts";
import { createProps, type Props } from "./arena/props.ts";
import { createRing } from "./arena/ring.ts";
import { createAnimator, type Act, type Animator } from "./body/animate.ts";
import { createBody, type Body } from "./body/build.ts";
import { createRig, type Rig, type Shot } from "./camera.ts";
import { createEffects, type Effects } from "./fx.ts";
import type { Quality } from "./quality.ts";

// The show: the hall, the ring, the crowd and everyone in it, kept in step with what the page is doing. On the select screen one
// wrestler turns on a spot in the ring; on the way to a match each comes down the ramp to their own screen and sparks; in a match
// every wrestler is posed from the rules each frame, the referee follows the action and counts the pins on the mat, the crowd rises
// with the big moments, and every hit, slam and finisher lands with stars, dust and a shake of the camera.

export type Scene3 =
  | { readonly kind: "empty" }
  | { readonly kind: "select"; readonly fighter: number; readonly bling: number }
  | { readonly kind: "entrance"; readonly fighter: number; readonly bling: number; readonly started: number }
  | { readonly kind: "match"; readonly match: MatchState; readonly blings: readonly number[] };

export interface Show {
  set(next: Scene3): void;
  // Moves everything on: `frac` is how far between the match's last tick and the next this frame falls.
  frame(dt: number, time: number, frac: number): void;
  // The last tick's events (as the rules code them), to land.
  land(events: readonly number[], match: MatchState): void;
  // How bright a flash the frame should carry, 0 to 1, and its colour.
  flash(): readonly [number, readonly [number, number, number]];
}

interface Actor {
  readonly body: Body;
  readonly animator: Animator;
  yaw: number;
  stride: number;
  x: number;
  z: number;
}

const referee: Wrestler = (() => {
  const base = roster[0];
  if (base === undefined) throw new RangeError("The roster is empty.");
  const { look, theme } = parseLook("referee human m #e0b590 short #2a1a14 none tee pants none clean #f4f4f4 #18181c #18181c R march 120 40");
  return { ...base, look, name: "Referee", nick: "", theme };
})();

function lights(scene: Scene, quality: Quality): void {
  scene.add(new HemisphereLight("#b9a6ff", "#3a1a28", 1.15));
  scene.add(new AmbientLight("#4a3a6a", 0.4));
  const key = new DirectionalLight("#ffe3b0", 2.2);
  key.position.set(-5, 11, 7);
  key.castShadow = quality.shadows > 0;
  key.shadow.mapSize.set(Math.max(512, quality.shadows), Math.max(512, quality.shadows));
  key.shadow.camera.left = -7;
  key.shadow.camera.right = 7;
  key.shadow.camera.top = 7;
  key.shadow.camera.bottom = -7;
  key.shadow.bias = -0.0008;
  scene.add(key);
  const rim = new DirectionalLight("#c9a8ff", 1.4);
  rim.position.set(4, 6, -9);
  scene.add(rim);
  const fill = new DirectionalLight("#7ff0e0", 0.55);
  fill.position.set(8, 3, 2);
  scene.add(fill);
  const spot = new SpotLight("#fff0d0", 9, 22, 0.5, 0.7, 1.4);
  spot.position.set(0, 9, 2);
  spot.target.position.set(0, 0, 0);
  scene.add(spot, spot.target);
}

export function createShow(scene: Scene, camera: PerspectiveCamera, quality: Quality): Show {
  scene.background = new Color("#120822");
  scene.fog = new FogExp2("#1a0b2e", 0.012);
  lights(scene, quality);
  const world = new Group();
  scene.add(world);
  const hall: Hall = createHall();
  world.add(hall.group);
  world.add(createRing().group);
  const props: Props = createProps();
  world.add(props.group);
  const crowd: Crowd = createCrowd(world, quality.amount);
  const effects: Effects = createEffects(world);
  const rig: Rig = createRig(camera);
  const detail = quality.amount >= 0.8 ? 1.5 : quality.amount >= 0.5 ? 1.9 : 2.5;
  const actors = new Map<string, Actor>();
  let showing: Scene3 = { kind: "empty" };
  let heat = 0.2;
  let flashLeft = 0;
  let flashColour: readonly [number, number, number] = [1, 1, 1];
  let finisherAt: Vector3 | null = null;
  let finisherLeft = 0;
  let lastCast = "";
  let lastScreen = "";
  const actorFor = (key: string, wrestler: Wrestler, bling: number): Actor => {
    const known = actors.get(key);
    if (known !== undefined) return known;
    const body = createBody(wrestler, { amount: quality.amount, bling, detail });
    world.add(body.group);
    const made = { animator: createAnimator(body, wrestler.fighter.index), body, stride: 0, x: 0, yaw: 0, z: 0 };
    actors.set(key, made);
    return made;
  };
  const keep = (keys: ReadonlySet<string>): void => {
    for (const [key, actor] of actors)
      if (!keys.has(key)) {
        actor.body.dispose();
        actors.delete(key);
      }
  };
  const move = (actor: Actor, act: Act, x: number, z: number, face: number | null, dt: number, time: number): void => {
    const moved = Math.hypot(x - actor.x, z - actor.z);
    const speed = dt > 0 ? moved / dt : 0;
    actor.x = x;
    actor.z = z;
    if (face !== null) {
      const want = yawOf(face);
      let delta = want - actor.yaw;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      actor.yaw += delta * (1 - Math.exp(-dt * 12));
    }
    const walking = (act.gait ?? 0) === 0 && speed > 0.4 && (act.lie ?? 0) === 0;
    actor.stride += speed * dt * 4.2;
    const gait = walking ? (speed > 3.2 ? 2 : 1) : (act.gait ?? 0);
    actor.animator.update(dt, { ...act, gait, stride: act.stride ?? actor.stride }, x, z, actor.yaw, time);
  };
  return {
    flash() {
      return [Math.max(0, flashLeft), flashColour];
    },
    frame(dt, time, frac) {
      const around: Vector3[] = [];
      let shot: Shot = { kind: "ring" };
      if (showing.kind === "select") {
        const wrestler = roster[showing.fighter];
        if (wrestler !== undefined) {
          const actor = actorFor(`select:${String(showing.fighter)}:${String(showing.bling)}`, wrestler, showing.bling);
          actor.yaw = Math.sin(time * 0.5) * 0.5;
          move(actor, { carry: true, mix: (Math.sin(time * 0.8) + 1) * 0.25, next: "flex", pose: "stance" }, 0, 0, null, dt, time);
          shot = { at: new Vector3(0, 0, 0), kind: "close", turn: 0 };
        }
      } else if (showing.kind === "entrance") {
        const wrestler = roster[showing.fighter];
        if (wrestler !== undefined) {
          const actor = actorFor(`entrance:${String(showing.fighter)}`, wrestler, showing.bling);
          const t = time - showing.started;
          const walk = Math.min(1, Math.max(0, (t - 1.6) / 4));
          const z = -13 + walk * 9.2;
          const into = Math.min(1, Math.max(0, (t - 5.6) / 0.8));
          const lift = t < 5.6 ? 0.4 - walk * 0.62 : -0.22 + into * 0.22;
          const act: Act = t < 1.6 || t > 6.4 ? { carry: true, lift, pose: "flex" } : { carry: true, gait: 1, lift, pose: "stand" };
          actor.yaw = 0;
          move(actor, act, 0, t > 6.4 ? -2 : z - into * 0.0, null, dt, time);
          shot = { at: new Vector3(0, lift, z), kind: "entrance" };
          if (t < 0.05) {
            effects.pyro(new Vector3(-3, 0.5, -13));
            effects.pyro(new Vector3(3, 0.5, -13));
          }
        }
      } else if (showing.kind === "match") {
        const { match } = showing;
        match.wrestlers.forEach((w, index) => {
          const wrestler = roster[w.fighter];
          if (wrestler === undefined) return;
          const actor = actorFor(`match:${String(index)}:${String(w.fighter)}`, wrestler, showing.kind === "match" ? (showing.blings[index] ?? 0) : 0);
          const shown = shownOf(match, index, frac, w.fighter);
          move(actor, { ...shown.act, lift: shown.lift + (shown.act.lift ?? 0) }, shown.x, shown.z, shown.face, dt, time);
          if (w.mode !== mode.out) around.push(new Vector3(shown.x, 0, shown.z));
        });
        // The referee keeps to the action's near side, out of the way, and goes down to count a pin.
        const ref = actorFor("referee", referee, 0);
        const pinned = match.wrestlers.find((w) => w.mode === mode.pinned);
        const centre = around.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(Math.max(1, around.length));
        const refAt = pinned === undefined ? new Vector3(centre.x * 0.5 + 1.6, 0, Math.min(2.4, centre.z + 1.9)) : new Vector3(pinned.x / 1_000 + 0.9, 0, pinned.z / 1_000 + 0.5);
        const refX = ref.x + (refAt.x - ref.x) * (1 - Math.exp(-dt * 3));
        const refZ = ref.z + (refAt.z - ref.z) * (1 - Math.exp(-dt * 3));
        move(ref, pinned === undefined ? { pose: "stand" } : { mix: Math.max(0, Math.sin(time * 6)), next: "cover", pose: "kneel" }, refX, refZ, null, dt, time);
        ref.yaw = Math.atan2(centre.x - refX, centre.z - refZ);
        if (finisherLeft > 0 && finisherAt !== null) shot = { at: finisherAt, kind: "finisher" };
      }
      finisherLeft -= dt;
      flashLeft -= dt * 2.5;
      heat = Math.max(0.15, heat - dt * 0.08);
      crowd.update(time, heat);
      hall.update(time);
      effects.update(dt, camera);
      rig.frame(dt, shot, around, time);
    },
    land(events, match) {
      for (const code of events) {
        const kind = Math.floor(code / 16);
        const who = match.wrestlers[code % 16];
        const at = who === undefined ? new Vector3() : new Vector3(who.x / 1_000, 1.2, who.z / 1_000);
        if (kind === event.hit) {
          effects.hit(at, false);
          rig.shake(0.18);
          heat = Math.min(1, heat + 0.05);
        } else if (kind === event.slam || kind === event.diveHit) {
          effects.slam(new Vector3(at.x, 0, at.z));
          effects.hit(at.setY(0.5), kind === event.diveHit);
          rig.shake(0.55);
          heat = Math.min(1, heat + 0.15);
        } else if (kind === event.finisher) {
          effects.hit(at, true);
          rig.shake(0.9);
          finisherAt = new Vector3(at.x, 0, at.z);
          finisherLeft = 1.4;
          flashLeft = 0.6;
          flashColour = [1, 0.85, 0.5];
          crowd.flash(1);
          heat = 1;
        } else if (kind === event.count3 || kind === event.tap || kind === event.elimination) {
          heat = 1;
          crowd.flash(1);
          effects.confetti();
        } else if (kind === event.kickout || kind === event.reversal || kind === event.taunt) {
          heat = Math.min(1, heat + 0.2);
          if (kind === event.taunt) crowd.flash(0.5);
        } else if (kind === event.zap) {
          effects.hit(at, false);
          flashLeft = 0.3;
          flashColour = [0.6, 0.8, 1];
        }
      }
    },
    set(next) {
      showing = next;
      // Only a change of cast (who is shown, how blinged, which scene) rebuilds anything; a match moving on just moves its bodies.
      const cast =
        next.kind === "match"
          ? `match:${String(next.match.stip)}:${next.match.wrestlers.map((w) => String(w.fighter)).join(",")}:${next.blings.join(",")}`
          : next.kind === "empty"
            ? "empty"
            : `${next.kind}:${String(next.fighter)}:${String(next.bling)}`;
      if (cast === lastCast) return;
      lastCast = cast;
      props.set(next.kind === "match" ? next.match.stip : 0);
      const keys = new Set<string>();
      if (next.kind === "select") keys.add(`select:${String(next.fighter)}:${String(next.bling)}`);
      if (next.kind === "entrance") {
        keys.add(`entrance:${String(next.fighter)}`);
        const wrestler = roster[next.fighter];
        if (wrestler !== undefined) hall.show(wrestler.name, wrestler.nick, [wrestler.look.colours[0], wrestler.look.colours[2]]);
      } else if (lastScreen !== "crest") {
        hall.show(null, "THE MAIN EVENT", ["#3a1f5a", "#f2c74a"]);
        lastScreen = "crest";
      }
      if (next.kind === "entrance") lastScreen = "name";
      if (next.kind === "match") {
        next.match.wrestlers.forEach((w, index) => keys.add(`match:${String(index)}:${String(w.fighter)}`));
        keys.add("referee");
      }
      keep(keys);
    },
  };
}
