import { Vector3 } from "three";

import { paceOf } from "../rules/move.ts";
import type { DayState } from "../rules/types.ts";
import { heightOf, type Actor } from "./actor.ts";
import type { Seat } from "./seat-pose.ts";
import type { Subject } from "./camera.ts";
import type { Way } from "./poses.ts";
import { type At, holdsOf } from "./holds.ts";
import type { Boarding, Handle } from "./riding.ts";
import type { Skate } from "./skating.ts";
import { doorstep, fitIn, seatsOn, type Place } from "./seats.ts";
import { flying } from "../rules/flight.ts";

// How the hero moves this frame: the clock and the frame's time (seconds), how high a jump has them (metres) and how far through it
// they are (-1 on the ground), and what they are doing on foot (`poses.ts`).
export interface Motion {
  readonly air: number;
  // A scene has them cheer.
  readonly cheer?: boolean;
  // Getting in or out of a ride (`riding.ts`).
  readonly boarding?: Boarding | null;
  readonly dt: number;
  // How far the ride under them has gone (metres), and the door handle a hand is on, if any (`riding.ts`).
  readonly gone?: number;
  readonly handle?: Handle | null;
  readonly hop: number;
  readonly seconds: number;
  // How they stand on a board (`skating.ts`).
  readonly skate?: Skate | null;
  readonly way: Way;
}

// How far each ride reaches out to either side (metres), so anyone running alongside keeps clear of it.
const halfWidth: Readonly<Record<string, number>> = {
  bike: 0.35,
  board: 0.25,
  moto: 0.4,
  scooter: 0.3,
  semi: 1.25,
};

// The hero where the rules put them, facing their heading, and the crew a step behind on either side, all walking at the hero's pace.
// On a ride each takes a seat (`seats.ts`) and sits, pedals or stands as it says; whoever has no seat runs alongside. On foot the hero
// crouches, crawls, climbs, hangs, sits or jumps as they are doing, and the crew walk upright on the street, waiting below a hero up a
// wall.
export function placeCast(
  cast: readonly Actor[],
  state: DayState,
  at: Subject & { readonly ground?: number },
  {
    air,
    boarding = null,
    cheer = false,
    dt,
    gone = 0,
    handle = null,
    hop,
    seconds,
    skate = null,
    way: given,
  }: Motion,
): Actor | undefined {
  // The dragon in the air flies (`rules/flight.ts`): its model's hover, its wings beating.
  const way = flying(state) ? "fly" : given;
  const riding = state.ride !== "foot";
  const seats = state.ride === "foot" ? [] : seatsOn(state.ride, state.rideId);
  const going = state.dir >= 0 && state.talk === null ? paceOf(state) : 0;
  const { heading } = at;
  const across = 0.8 + (halfWidth[state.ride] ?? 1);
  // An actor at a point in the ride's own frame (x across, z forward), its feet at a height, moving at a pace and sitting as told; the
  // hero alone takes the way and the jump.
  const put = (
    actor: Actor,
    x: number,
    y: number,
    z: number,
    pace: number,
    seat: Seat,
    lead = false,
  ): void => {
    actor.root.visible = true;
    actor.root.position.set(
      at.x + Math.sin(heading) * x + Math.cos(heading) * z,
      y,
      at.z - Math.cos(heading) * x + Math.sin(heading) * z,
    );
    actor.root.rotation.set(0, Math.PI / 2 - heading, 0);
    actor.root.scale.setScalar(1);
    actor.seat(seat);
    actor.move(
      pace,
      seconds,
      dt,
      state.talk !== null,
      cheer || (state.ended && state.cause === "beach"),
      (lead || way === "swim") && seat === null ? way : "upright",
      lead && seat === null ? air : -1,
    );
    if (lead && seat === null) actor.root.position.y += hop;
  };
  // Someone in a seat, made to fit under the roof; on the way in or out, between the seat and the open door, or walking over to it.
  const sit = (actor: Actor, slot: Place, crew: number): void => {
    const part = boarding?.part ?? 1;
    const size = slot.room === undefined ? 1 : fitIn(slot, actor.sits);
    const inside = part > 0.5;
    const { position, scale } = actor.root;
    put(
      actor,
      slot.x,
      at.y + slot.y - actor.hip() * size,
      slot.z,
      inside ? going : 6,
      inside ? slot.seat : null,
    );
    if (boarding !== null && part < 1) {
      const [across, along] = doorstep(boarding.ride);
      const [x, z] = crew < 0 ? [across, along] : [-across, along - crew];
      const door = {
        x: at.x + Math.sin(heading) * x + Math.cos(heading) * z,
        z: at.z - Math.cos(heading) * x + Math.sin(heading) * z,
      };
      const from = {
        x: boarding.x + (door.x - boarding.x) * boarding.walked,
        z: boarding.z + (door.z - boarding.z) * boarding.walked,
      };
      // Up into it as they go in, facing the way in.
      if (!inside)
        actor.root.rotation.y =
          Math.PI / 2 - heading + (crew < 0 ? -1 : 1) * 1.2 * (1 - part);
      position.set(
        from.x + (position.x - from.x) * part,
        at.y + (inside ? position.y - at.y : 0.25 * part),
        from.z + (position.z - from.z) * part,
      );
    }
    scale.setScalar(1 + (size - 1) * part);
  };
  // Someone in a seat, or standing on board a boat or a helicopter, or (with no seat left) running beside the ride.
  const board = (actor: Actor, slot: number, crew: number): void => {
    const place = seats[slot];
    if (place?.seat === "seat") sit(actor, place, crew);
    else if (place !== undefined) {
      const feet =
        place.seat === "deck" || place.seat === "board"
          ? place.y
          : place.y - actor.hip();
      put(actor, place.x, at.y + feet, place.z, going, place.seat);
    } else if (seats.length === 0)
      put(
        actor,
        crew < 0 ? 0 : crew === 0 ? 1.7 : -1.7,
        at.y + 0.7,
        crew < 0 ? 0 : -0.5,
        0,
        null,
      );
    else
      put(
        actor,
        crew % 2 === 0 ? across : -across,
        at.y,
        -0.6 - Math.floor(crew / 2) * 1.3,
        going,
        null,
      );
  };
  // Out of the driver's seat onto the street: it is beside them, a door's width to their right.
  const stepOut = (actor: Actor, { id, part, ride }: Boarding): void => {
    const [place] = seatsOn(ride, id);
    if (place === undefined) return;
    const size = 1 + (fitIn(place, actor.sits) - 1) * part;
    const inside = part > 0.5;
    const feet = inside ? place.y - actor.hip() * size : 0.25 * part;
    put(
      actor,
      (place.x - doorstep(ride)[0]) * part,
      at.y + feet,
      place.z * part,
      0,
      inside ? place.seat : null,
    );
    actor.root.scale.setScalar(size);
  };
  // Hands on the bars or the wheel and feet on the pegs, in the ride's own frame; whoever rides behind holds the one in front.
  const world = ([x, y, z]: At): Vector3 =>
    new Vector3(
      at.x + Math.sin(heading) * x + Math.cos(heading) * z,
      at.y + y,
      at.z - Math.cos(heading) * x + Math.sin(heading) * z,
    );
  const holdRide = (actor: Actor, slot: number): void => {
    if (state.ride === "foot" || seats[slot] === undefined) return;
    if (slot > 0) {
      if (state.ride !== "moto") return;
      const waist = [world([0.17, 1.2, -0.36]), world([-0.17, 1.2, -0.36])];
      const [left, right] = waist;
      if (left !== undefined && right !== undefined)
        actor.hold({ hands: [left, right], palms: 0, part: 1 });
      return;
    }
    const on = holdsOf(state.ride, state.rideId, gone);
    if (on === null) return;
    actor.hold({
      feet: on.feet && [world(on.feet[0]), world(on.feet[1])],
      hands: [world(on.hands[0]), world(on.hands[1])],
      palms: on.palms,
      // Onto the wheel once they are in their seat.
      part: Math.max(0, Math.min(1, ((boarding?.part ?? 1) - 0.6) * 2.5)),
    });
  };
  const lead = cast[state.hero];
  if (lead !== undefined) {
    if (riding) {
      board(lead, 0, -1);
      holdRide(lead, 0);
      if (skate !== null) lead.stand(skate.rider, heightOf(state.hero));
    } else if (boarding !== null) stepOut(lead, boarding);
    // On a WAGMI letter's top the hero sits on its front edge, legs over the face.
    else if (way === "sit") put(lead, 0, at.y - lead.hip(), 0.16, 0, "ledge");
    else put(lead, 0, at.y, 0, going, null, true);
    if (handle !== null) lead.touch(handle.at, handle.part);
  }
  // Up a wall the hero has climbed away from the crew, who stay on the ground (at the foot of the wall, a step back from it; under a
  // letter's seat, on the terrace in front of it).
  const up = way === "climb" || way === "hang" || way === "sit";
  const ground = up ? (at.ground ?? 0) : at.y;
  const back = !up ? -0.5 : way === "sit" ? 2.6 : -1.6;
  state.crew.forEach((hero, slot) => {
    const mate = cast[hero];
    if (mate === undefined) return;
    if (riding) {
      board(mate, slot + 1, slot);
      holdRide(mate, slot + 1);
    } else put(mate, slot === 0 ? 1.7 : -1.7, ground, back, going, null);
  });
  return lead;
}

// The cast as it is drawn: a hero wearing a statue's mask is that statue come to life.
export const castFor = (
  cast: readonly Actor[],
  forms: readonly Actor[],
  state: Pick<DayState, "form" | "hero">,
): readonly Actor[] =>
  state.form < 0
    ? cast
    : cast.map((actor, hero) =>
        hero === state.hero ? (forms[state.form] ?? actor) : actor,
      );
