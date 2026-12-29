import { swimOn } from "./swim.ts";
import { Group, Quaternion, Vector3 } from "three";

import type { Limbs } from "../holding.ts";
import { legReach, poseFor, type Way } from "../poses.ts";
import { seatAngles, type Seat } from "../seat-pose.ts";
import { type Doing, type Pose, poses } from "./acts.ts";
import { Alive } from "./alive.ts";
import { type Character, characters } from "./characters.ts";
import { Feel } from "./feel.ts";
import { Figure } from "./figure.ts";
import { Gait } from "./gait.ts";
import { goAbout } from "./going.ts";
import { rested } from "../holding.ts";
import { limbsOf } from "./figure-limbs.ts";
import { Leg } from "./legs.ts";
import type { CreatureName } from "./shape.ts";
import { clamp, Dangle, settle, shortest, Spring } from "./springs.ts";

// One hero of the game, alive (after Floe Run's): it runs on feet that stay where they fall, leans with its own weight, looks about and
// blinks, and gets up to something when it is left alone. The layers go on in this order each frame: how it gets about, what it is doing,
// what it is like (breath, a blink, a habit), what hangs on it, and last its feet. On a ride it sits as the seat says, and up a wall or on
// its knees it holds itself as `poses.ts` says. It is stood up to a height in metres and faces along its root's +z.
export interface Rigged {
  // Their arms and legs, for holding on to things (`holding.ts`).
  readonly limbs?: Limbs;
  // Whether its pictures are read, for one that has any to wait for.
  readonly ready?: () => boolean;
  // How high the hips stand above the feet (metres).
  readonly hip: number;
  readonly root: Group;
  update(
    pace: number,
    dt: number,
    cheering: boolean,
    seat?: Seat,
    way?: Way,
    air?: number,
  ): void;
}

const order: readonly Pose[] = ["win", "duck", "hover", "hop"];
// What a hero is doing with its body, by its way, whether it is off the ground, and whether it cheers.
export const actFor = (
  way: Way,
  air: number,
  cheering: boolean,
  quad: boolean,
): Pose | null =>
  cheering
    ? "win"
    : way === "fly"
      ? "hover"
      : way === "climb" || way === "hang" || way === "sit" || way === "swim"
        ? null
        : air >= 0
          ? "hop"
          : way === "crouch" || (way === "crawl" && quad)
            ? "duck"
            : null;
// The ways in which the limbs are held as told, and the feet are not on the ground to walk on.
const held = (way: Way, quad: boolean): boolean =>
  way === "climb" ||
  way === "hang" ||
  way === "swim" ||
  (way === "crawl" && !quad);

const sides = ["L", "R"] as const;
// A pace is centimetres a tick, thirty ticks a second.
const metresPerSecond = 0.3;

function sitDown(figure: Figure, quad: boolean, seat: Seat, crank: number) {
  if (seat === null) return;
  const lean = seatAngles(seat, 0, crank).lean;
  if (quad) {
    // Up on its haunches, forelegs to the wheel.
    figure.turn("root", -0.95);
    figure.turn("neck", 0.5);
    figure.turn("head", 0.4);
  } else {
    figure.turn("body", lean);
    figure.turn("head", -lean * 0.8);
  }
  sides.forEach((side, k) => {
    const turn = seatAngles(seat, k, crank);
    const out = (k === 0 ? 1 : -1) * turn.spread;
    if (quad) {
      figure.turn(`bleg.${side}`, turn.hip * 0.35, 0, out);
      figure.turn(`bshin.${side}`, turn.knee * 0.4);
      figure.turn(`fleg.${side}`, 0.1 + turn.shoulder * 0.3);
      figure.turn(`fshin.${side}`, turn.elbow * 0.6);
      return;
    }
    figure.turn(`leg.${side}`, turn.hip, 0, out);
    figure.turn(`shin.${side}`, turn.knee);
    figure.turn(`foot.${side}`, -(turn.hip + turn.knee) * 0.7);
    figure.turn(`arm.${side}`, turn.shoulder, 0, (k === 0 ? -1 : 1) * 0.2);
    figure.turn(`fore.${side}`, turn.elbow);
  });
}

function holdOn(
  figure: Figure,
  quad: boolean,
  way: Way,
  pace: number,
  time: number,
  hip: number,
): void {
  const pose = poseFor(way, pace, time, -1);
  if (quad) figure.turn("root", -1.2);
  else figure.turn("body", pose.lean, pose.twist);
  figure.turn("head", pose.neck);
  sides.forEach((side, k) => {
    const leg = pose.legs[k] ?? pose.legs[0];
    const arm = pose.arms[k] ?? pose.arms[0];
    const out = k === 0 ? 1 : -1;
    const [thigh, shin, foot] = quad
      ? ["bleg", "bshin", "bfoot"]
      : ["leg", "shin", "foot"];
    const [upper, fore] = quad ? ["fleg", "fshin"] : ["arm", "fore"];
    figure.turn(`${thigh}.${side}`, leg.hip, 0, out * leg.spread);
    figure.turn(`${shin}.${side}`, leg.knee);
    figure.turn(`${foot}.${side}`, -(leg.hip + leg.knee) * 0.6);
    figure.turn(`${upper}.${side}`, arm.shoulder, 0, out * arm.out);
    figure.turn(`${fore}.${side}`, arm.elbow);
  });
  // On hands and knees the hips come down as far as the legs do.
  if (pose.planted) {
    const reach = Math.max(
      ...pose.legs.map((leg) => legReach(leg, hip * 0.5, hip * 0.5, 0.05)),
    );
    figure.shift("root", 0, reach - hip, 0);
  }
}

export function rigged(
  name: CreatureName,
  height: number,
  // Changes the figure as it is made: the stone it is in, a mask on its head.
  dress: (figure: Figure) => void = () => undefined,
): Rigged {
  const character: Character = characters[name];
  const { quad } = character;
  const figure = new Figure(name, character.look, character.lid);
  dress(figure);
  const size = height / character.tall;
  const root = new Group();
  root.name = `model-${name}`;
  const tilt = new Group();
  root.add(tilt);
  tilt.add(figure.root);
  root.updateMatrixWorld(true);
  // Measured at the size it was sculpted, before it is stood up to its height.
  const gait = new Gait(
    character.legs.map(([thigh, shin, foot, beat]) => [
      new Leg(figure, [thigh, shin, foot]),
      beat,
    ]),
  );
  const limbs = rested(limbsOf(figure, quad), size);
  root.scale.setScalar(size);
  const dangles = character.dangles.map((spec) => new Dangle(spec));
  const amounts = new Map<Pose, { k: number; since: number }>();
  const squash = new Spring(150, 11);
  const pitch = new Spring(60, 11);
  const bank = new Spring(70, 11);
  const feel = new Feel();
  const alive = new Alive(name);
  // The feet are worked out on a road of the hero's own, straight ahead: how far down it they have come is all that matters.
  const place = new Vector3();
  const velocity = new Vector3();
  const level = new Quaternion();
  const facing = new Vector3();
  let swum = 0;
  let [time, yaw, off, begun, crank] = [
    name.length * 1.7 + name.charCodeAt(0) * 0.13,
    0,
    0,
    false,
    0,
  ];
  const act = (wanted: Pose | null, dt: number): void => {
    for (const pose of order) {
      const known = amounts.get(pose) ?? { k: 0, since: 0 };
      amounts.set(pose, known);
      const on = pose === wanted;
      if (on && known.k < 0.02) known.since = 0;
      known.k += ((on ? 1 : 0) - known.k) * settle(on ? 17 : 11, dt);
      if (known.k < 0.01) {
        known.k = 0;
        continue;
      }
      known.since += dt;
      const doing: Doing = { character, figure, since: known.since, time };
      poses[pose](doing, known.k);
    }
  };
  const much = (pose: Pose): number => amounts.get(pose)?.k ?? 0;
  return {
    hip: character.hip * size,
    limbs,
    root,
    update(pace, dt, cheering, seat = null, way = "upright", air = -1) {
      time += dt;
      const still = seat !== null || held(way, quad);
      const speed = still ? 0 : (pace * metresPerSecond) / size;
      velocity.set(0, 0, speed);
      place.z = (place.z + speed * dt) % 1000;
      // How fast it is turning, from the way it faces now.
      root.updateWorldMatrix(true, false);
      root.getWorldDirection(facing);
      const now = Math.atan2(facing.x, facing.z);
      const turned =
        begun && dt > 0 ? clamp(shortest(yaw, now) / dt, -8, 8) : 0;
      yaw = now;
      if (!begun) {
        feel.begin(velocity, 0);
        gait.reset();
      }
      begun = true;
      const pull = feel.step(velocity, 0, 0, turned, dt);
      const wanted = still ? null : actFor(way, air, cheering, quad);
      const aloft = !still && (air >= 0 || way === "fly");
      if (aloft !== off > 0.5) squash.kick(aloft ? 3.4 : -3.6);
      off = aloft ? 1 : Math.max(0, off - dt * 14);
      figure.rest();
      figure.gaze(0, 0);
      figure.lids(0, 0);
      if (!still)
        goAbout(
          figure,
          character,
          gait.drive * (1 - off),
          gait.stride,
          speed,
          aloft,
        );
      act(wanted, dt);
      alive.live(
        {
          centre: character.tall / 2,
          doing: { character, figure, time },
          eyesOn: null,
          much,
          place,
          select: false,
          speed: still ? 1 : speed,
          wanted,
          yaw: 0,
        },
        dt,
      );
      for (const dangle of dangles)
        figure.turn(dangle.spec.bone, ...dangle.step(pull, time, dt));
      // Back as it brakes, on as it starts; over into a turn; pressed flat as it lands.
      const lean = clamp((feel.pull.ahead - speed) * 0.05, -0.3, 0.3);
      pitch.step(aloft || still ? 0 : lean, dt);
      bank.step(
        still ? 0 : clamp(-turned * 0.05 * Math.min(1, speed / 4), -0.3, 0.3),
        dt,
      );
      squash.step(0, dt);
      const pressed = clamp(squash.value, -0.35, 0.35);
      tilt.rotation.set(pitch.value, 0, bank.value);
      tilt.scale.set(1 - pressed * 0.5, 1 + pressed, 1 - pressed * 0.5);
      crank += dt * (pace > 0 ? 3 + pace * 0.25 : 0.4);
      if (seat !== null) return sitDown(figure, quad, seat, crank);
      // In the water they stretch out as they get going and tread it when they stop.
      swum += ((pace > 0 ? 1 : 0) - swum) * settle(4, dt);
      if (way === "swim")
        return swimOn(figure, quad, swum, time, character.hip, character.tall);
      if (held(way, quad))
        return holdOn(figure, quad, way, pace, time, character.hip);
      const tuck = way === "fly" ? 0.25 : 0.42;
      gait.update(
        dt,
        place,
        0,
        velocity,
        1,
        Math.max(off, much("win") * 0.6),
        tuck,
      );
      root.updateMatrixWorld(true);
      root.getWorldQuaternion(level);
      gait.bend(place, root.matrixWorld, level);
    },
  };
}
