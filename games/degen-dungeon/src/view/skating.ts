import { Quaternion, Vector3 } from "three";

import { parkHeight } from "../rules/skate-park.ts";
import { cruise, sprint } from "../rules/skate.ts";
import type { DayState } from "../rules/types.ts";
import { turnTo, type Subject } from "./camera.ts";
import { hillAt } from "./hill.ts";
import type { Stance } from "./holding.ts";
import {
  airs,
  eased,
  flat,
  framed,
  popHeight,
  popLasts,
  popPitch,
  pushFoot,
  pushLasts,
  railUnder,
  scooped,
  spun,
  type Trick,
} from "./skate-moves.ts";

// Somebody on a board, joint by joint: side on to the way they go, knees easy, leaning into a curve and square to whatever slope is
// under the wheels; the back foot down along the ground to push; crouched before a pop, their feet leaving the board as it turns and
// catching it; over a lip of the half pipes or the bowl and round in the air; down on to a rail and along it. The rules say how fast and
// which way it rolls and when it leaves a lip (`rules/skate.ts`); the rest is only to be looked at.
export interface Skate {
  // How high off the ground the board is (metres), for the shadow and the camera.
  readonly air: number;
  readonly board: { readonly at: Vector3; readonly turn: Quaternion };
  readonly rider: Stance;
  // The trick that has just begun, if one has.
  readonly trick: string | null;
}
export interface Skating {
  jump(): void;
  // `tall`: how tall whoever rides it is (metres). Null off a board.
  ride(
    state: DayState,
    at: Subject,
    tall: number,
    seconds: number,
    dt: number,
  ): Skate | null;
}
const deck = 0.125;
const settle = (rate: number, dt: number): number => 1 - Math.exp(-rate * dt);
const up = new Vector3(0, 1, 0);
const left = new Vector3(1, 0, 0);
const front = new Vector3(0, 0, 1);

export function createSkating(): Skating {
  // The pop under way: since when, how high, how many times they have asked, and of which tricks.
  let pop: { asked: number; since: number; tricks: readonly Trick[] } | null =
    null;
  let [asked, wants] = [0, false];
  let [clock, heading, was, crouch, lean, pushing] = [0, 0, 0, 0.1, 0, -1];
  let [rested, grind, wind] = [0, 0, 0];
  let flying = -1;
  let on = false;
  const slope = new Vector3(0, 1, 0);
  const board = { at: new Vector3(), turn: new Quaternion() };
  const spin = new Quaternion();
  const [way, normal, body, across] = [
    new Vector3(),
    new Vector3(),
    new Vector3(),
    new Vector3(),
  ];
  const turnBody = new Quaternion();
  const point = (x: number, y: number, z: number): Vector3 =>
    new Vector3(x, y, z).applyQuaternion(board.turn).add(board.at);
  return {
    jump() {
      wants = true;
    },
    ride(state, at, tall, seconds, dt) {
      if (state.ride !== "board") {
        [on, wants, pop] = [false, false, null];
        return null;
      }
      if (!on) {
        [on, heading, was, flying] = [true, at.heading, at.heading, -1];
        slope.copy(up);
      }
      clock = seconds;
      const { air } = state;
      const speed = state.roll / 10;
      const facing = (state.rollDir * Math.PI) / 8;
      heading += turnTo(heading, facing) * settle(air === null ? 11 : 30, dt);
      const turned = turnTo(was, heading) / Math.max(0.001, dt);
      was = heading;
      let trick: string | null = null;
      // Asked for something: off the ground, or up in the air already.
      if (wants) {
        wants = false;
        if (air !== null) asked = Math.min(airs.length - 1, asked + 1);
        else if (pop === null) {
          pop = {
            asked: 0,
            since: clock,
            tricks: state.gait === 2 ? scooped : flat,
          };
          trick = pop.tricks[0]?.name ?? null;
        } else if (clock - pop.since < 0.4) {
          pop.asked = Math.min(pop.tricks.length - 1, pop.asked + 1);
          trick = pop.tricks[pop.asked]?.name ?? null;
        }
        if (air !== null) trick = airs[asked]?.name ?? null;
      }
      const ground = hillAt(at.x, at.z);
      board.at.set(at.x, ground, at.z);
      let [high, tuck, reach, loose] = [0, 0, 0.62, 0];
      if (air !== null) {
        // Over the lip: up the wall, round in the air, and down it nose first.
        if (flying !== air.at) {
          [flying, asked, pop] = [air.at, 0, null];
          trick = airs[0]?.name ?? null;
        }
        const part = Math.min(1, (state.tick - air.at) / air.long);
        const [ox, oz] = [air.out[0] / 1_024, air.out[1] / 1_024];
        const lip =
          parkHeight(state.x + ox * 60, state.z + oz * 60) / 100 -
          parkHeight(state.x, state.z) / 100;
        high = (Math.max(0, lip) + air.high / 100) * 4 * part * (1 - part);
        const round =
          Math.PI * eased(part) * (1 + 2 * (airs[asked]?.turns ?? 0));
        const side = air.along < 0 ? -1 : 1;
        normal.set(-ox, 0.35, -oz).normalize();
        across.crossVectors(up, normal).setY(0).normalize();
        way
          .copy(up)
          .multiplyScalar(Math.cos(round))
          .addScaledVector(across, Math.sin(round) * side);
        slope.lerp(normal, settle(16, dt)).normalize();
        framed(way, slope, board.turn);
        tuck = 0.2 * Math.sin(part * Math.PI);
        reach = asked === 1 || asked === 0 ? 0.62 : 0.4;
      } else {
        // On the ground: square to it, looked at a hand's width to every side.
        const e = 0.14;
        normal
          .set(
            hillAt(at.x - e, at.z) - hillAt(at.x + e, at.z),
            2 * e,
            hillAt(at.x, at.z - e) - hillAt(at.x, at.z + e),
          )
          .normalize();
        slope.lerp(normal, settle(20, dt)).normalize();
        way.set(Math.cos(heading), 0, Math.sin(heading));
        framed(way, slope, board.turn);
      }
      // A pop, and the board turning under it; and a rail, come down on.
      const part = pop === null ? 1 : (clock - pop.since) / popLasts;
      const rail = air === null ? railUnder(at.x, at.z, heading) : null;
      const over =
        rail !== null && (grind > 0 || (part > 0.35 && part < 1)) ? rail : null;
      if (over !== null) {
        if (grind === 0) trick = "50-50 GRIND";
        grind = Math.min(1, grind + dt * 9);
        pop = null;
      } else if (grind > 0) {
        // Off the end of it, with a hop.
        grind = 0;
        pop = { asked: 0, since: clock - popLasts * 0.45, tricks: [] };
      }
      if (over !== null) {
        board.at.x += (over.x - board.at.x) * grind;
        high = over.y * (0.6 + 0.4 * grind);
        tuck = 0.06;
        loose = 0;
      } else if (pop !== null && part >= 1) pop = null;
      else if (pop !== null) {
        const { flip = 0, shove = 0 } = pop.tricks[pop.asked] ?? {};
        high = popHeight(part, 0.52 + Math.min(0.3, speed * 0.01));
        tuck = 0.16 * Math.sin(part * Math.PI);
        loose =
          (flip === 0 && shove === 0 ? 0 : 1) * Math.sin(spun(part) * Math.PI);
        board.turn
          .multiply(spin.setFromAxisAngle(left, -popPitch(part)))
          .multiply(
            spin.setFromAxisAngle(up, shove * 2 * Math.PI * spun(part)),
          );
        board.at.addScaledVector(slope, high);
        // (Turned about its own middle, which is above its wheels.)
        if (flip !== 0) {
          body.set(0, 0.09, 0).applyQuaternion(board.turn);
          board.at.add(body);
          board.turn.multiply(
            spin.setFromAxisAngle(front, flip * 2 * Math.PI * spun(part)),
          );
          body.set(0, -0.09, 0).applyQuaternion(board.turn);
          board.at.add(body);
        }
      }
      if (air !== null || over !== null) board.at.y += high;
      // Pushing: one after another till they are up to speed, and then one now and again.
      const level = slope.y > 0.97;
      const most = state.gait === 1 ? sprint : cruise;
      const wanted =
        state.dir >= 0 &&
        state.gait !== 2 &&
        level &&
        pop === null &&
        over === null &&
        air === null &&
        state.talk === null;
      rested += dt;
      if (pushing >= 0) {
        pushing += dt / pushLasts;
        if (pushing >= 1 || !level || pop !== null || air !== null)
          [pushing, rested] = [-1, 0];
      }
      if (
        pushing < 0 &&
        wanted &&
        (state.roll < most * 0.96 ? rested > 0.05 : rested > 2.6)
      )
        pushing = 0;
      const kick =
        pushing < 0 ? 0 : Math.sin(Math.min(1, pushing) * Math.PI) ** 0.6;
      // How they stand: lower the faster and the steeper, lowest just before a pop; leaning into the turn; and square to the slope.
      const low =
        0.08 +
        Math.min(0.08, speed * 0.003) +
        (1 - slope.y) * 0.1 +
        (state.gait === 2 ? 0.2 : 0) +
        (pop !== null && part < 0.12 ? 0.16 : 0);
      crouch += ((low + tuck) * (tall / 1.75) - crouch) * settle(12, dt);
      lean +=
        (Math.max(-0.42, Math.min(0.42, turned * speed * 0.006)) - lean) *
        settle(8, dt);
      wind += dt;
      body.copy(slope).lerp(up, slope.y > 0.6 ? 0.35 : 0.12);
      across.crossVectors(up, way).normalize();
      body.addScaledVector(across, -lean).normalize();
      // Side on, their left foot ahead; turned to face where they are going to push.
      const open = 1.05 - kick * 0.85;
      way.applyAxisAngle(body, -open);
      framed(way, body, turnBody);
      const seat = point(0, deck, -0.02).addScaledVector(body, -crouch);
      const [px, py, pz] = pushFoot(Math.max(0, pushing));
      const lifted = (foot: Vector3): Vector3 =>
        foot.addScaledVector(body, loose * 0.16);
      const ahead = lifted(point(0, deck, 0.23));
      const behind =
        pushing < 0
          ? lifted(point(0.01, deck, -0.24))
          : point(-px, py + (1 - Math.min(1, pushing / 0.2)) * 0, pz);
      const beat = Math.sin(wind * 2.1) * 0.03;
      const wide = air !== null || pop !== null || over !== null ? 1 : 0.55;
      return {
        air: high,
        board,
        rider: {
          at: seat,
          feet: [ahead, behind],
          // Out to either side for balance, up in the air; one hand down on the board in a grab.
          grab: air !== null && asked === 1 ? point(-0.12, deck, 0.05) : null,
          hands: [
            [0.3 * wide + 0.16, 0.5 + 0.2 * wide + beat, 0.14 + kick * 0.05],
            [
              0.3 * wide + 0.14,
              0.48 + 0.14 * wide - beat,
              0.02 + reach * 0.1 * wide,
            ],
          ],
          turn: turnBody,
          up: body,
        },
        trick,
      };
    },
  };
}
