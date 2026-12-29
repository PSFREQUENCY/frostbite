import { Vector3 } from "three";

import type { DayState, Ride } from "../rules/types.ts";
import { turnTo, type Subject } from "./camera.ts";
import { handleOf } from "./holds.ts";
import type { Rides } from "./rides.ts";
import { doored, doorLength, swing, through } from "./seats.ts";
import type { Town } from "./town.ts";

// The ride under the hero, and its door. Come up to the driver's side of anything with a door and it opens; press to get in and the hero
// steps through it and sits down inside, and it shuts behind them. The ride stays where it was parked until it is driven, and then draws
// out into the street, to where the rules have it. Getting out it pulls over, the door opens, and the hero steps out beside it (the town
// leaves out its own copy of whatever is drawn here).
export interface Riding {
  // Before the town is drawn: notes a change of ride and whose door the hero is at, and names the ride on the street the town should not
  // draw ("" for none).
  track(state: DayState, at: Subject, seconds: number, dt: number): string;
  // Where the ride (or the hero on foot) is shown, for where the rules have it.
  where(state: DayState, at: Subject): Subject;
  // Someone on their way through its door, or null once they are in, or out.
  boarding(state: DayState, at: Subject, seconds: number): Boarding | null;
  // The driver's door's handle while a hand should be on it (metres), and how much; and how far the ride has gone.
  handle(state: DayState, at: Subject, seconds: number): Handle | null;
  gone(): number;
  show(state: DayState, at: Subject, seconds: number): void;
}
export interface Handle {
  readonly at: Vector3;
  readonly part: number;
}

// Where someone getting in or out is: how far through the door (0 standing at it, 1 sitting inside), how far they have walked over to
// it, and where they set out from (metres).
export interface Boarding {
  readonly id: string;
  readonly part: number;
  readonly ride: Exclude<Ride, "foot">;
  readonly walked: number;
  readonly x: number;
  readonly z: number;
}

interface Open {
  readonly id: string;
  readonly ride: Exclude<Ride, "foot">;
  part: number;
}

// A hand is on the handle before the door moves.
const before = -0.55;
export function createRiding(rides: Rides, town: Town): Riding {
  let was: Ride = "foot";
  let wasId = "";
  let since = -99;
  // The one just got out of, and where it was shown then; the one whose door stands open as the hero comes up.
  let out: {
    readonly from: Subject;
    readonly id: string;
    readonly ride: Exclude<Ride, "foot">;
  } | null = null;
  let door: Open | null = null;
  // How far from the rules' place the ride is still shown, and the way it faces, until it has drawn out.
  let off = { heading: 0, part: 0, x: 0, z: 0 };
  let last: Subject = { heading: 0, x: 0, y: 0, z: 0 };
  const facing = (turn: number): number => Math.PI / 2 - turn;
  const where = (state: DayState, at: Subject): Subject =>
    state.ride === "foot" || off.part <= 0
      ? at
      : {
          heading:
            at.heading +
            turnTo(at.heading, off.heading) * Math.min(1, off.part),
          x: at.x + (off.x - at.x) * off.part,
          y: at.y,
          z: at.z + (off.z - at.z) * off.part,
        };
  const parkedAt = (id: string): Subject | null => {
    const at = town.parked.standsAt(id);
    return at === undefined
      ? null
      : { heading: facing(at.turn), x: at.x, y: 0, z: at.z };
  };
  const draw = (
    ride: Exclude<Ride, "foot">,
    id: string,
    at: Subject,
    seconds: number,
    open: number,
  ): void =>
    rides.show(
      ride,
      at.x,
      at.y,
      at.z,
      facing(at.heading),
      seconds,
      id === "" ? undefined : town.paintOf(id),
      open,
      id,
    );
  // Where a handle is in the world, on a ride standing at a place.
  const placed = (
    ride: Exclude<Ride, "foot">,
    id: string,
    { heading, x, y, z }: Subject,
    open: number,
  ): Vector3 | null => {
    const on = handleOf(ride, id, open);
    if (on === null) return null;
    const [a, b, c] = on;
    return new Vector3(
      x + Math.sin(heading) * a + Math.cos(heading) * c,
      y + b,
      z - Math.cos(heading) * a + Math.sin(heading) * c,
    );
  };
  return {
    gone: () => rides.gone(),
    handle(state, at, seconds) {
      const t = seconds - since;
      const held = (spot: Vector3 | null, part: number): Handle | null =>
        spot === null || part <= 0 ? null : { at: spot, part };
      if (state.ride !== "foot")
        return !doored(state.ride) || t > 0.55
          ? null
          : held(
              placed(state.ride, state.rideId, where(state, at), swing(t)),
              Math.min(1, (0.55 - t) * 5),
            );
      if (door === null) return null;
      const by = parkedAt(door.id);
      // Out to it, on it as it opens, and off it again once it stands open.
      const { part } = door;
      return by === null
        ? null
        : held(
            placed(door.ride, door.id, by, Math.max(0, part)),
            part < 0 ? 1 - part / before : Math.min(1, (1 - part) * 4),
          );
    },
    boarding(state, at, seconds) {
      const t = seconds - since;
      const { x, z } = at;
      if (t < 0 || t >= doorLength) return null;
      if (state.ride !== "foot")
        return doored(state.ride)
          ? {
              id: state.rideId,
              part: through(t),
              ride: state.ride,
              walked: Math.min(1, t / 0.45),
              x,
              z,
            }
          : null;
      return out === null
        ? null
        : { id: out.id, part: 1 - through(t), ride: out.ride, walked: 1, x, z };
    },
    show(state, at, seconds) {
      const t = seconds - since;
      if (state.ride !== "foot") {
        const open = doored(state.ride) ? swing(t) : 0;
        // Already open as the hero came up: it stays so until they are in.
        const held = door !== null && t < 0.6 ? door.part : 0;
        draw(
          state.ride,
          state.rideId,
          where(state, at),
          seconds,
          Math.max(open, held),
        );
        return;
      }
      if (out !== null && t < doorLength) {
        const to = town.parked.leftAt(out.id);
        if (to !== undefined) {
          const part = Math.min(1, t / 0.45);
          const { from } = out;
          draw(
            out.ride,
            out.id,
            {
              heading:
                from.heading + turnTo(from.heading, facing(to.turn)) * part,
              x: from.x + (to.x - from.x) * part,
              y: 0,
              z: from.z + (to.z - from.z) * part,
            },
            seconds,
            swing(t),
          );
          return;
        }
      }
      const by = door === null ? null : parkedAt(door.id);
      if (door === null || by === null) rides.show("foot", 0, 0, 0, 0, seconds);
      else draw(door.ride, door.id, by, seconds, Math.max(0, door.part));
    },
    track(state, at, seconds, dt) {
      const { ride, rideId } = state;
      if (ride !== was) {
        since = seconds;
        out =
          ride === "foot" && was !== "foot" && doored(was) && wasId !== ""
            ? { from: last, id: wasId, ride: was }
            : null;
        const from = ride === "foot" ? null : parkedAt(rideId);
        off =
          from === null
            ? { heading: 0, part: 0, x: 0, z: 0 }
            : { heading: from.heading, part: 1, x: from.x, z: from.z };
        if (door?.id !== rideId) door = null;
        [was, wasId] = [ride, rideId];
      }
      if (ride !== "foot") {
        // Once it is driven it draws out into the street.
        if (state.dir >= 0 && state.talk === null)
          off = { ...off, part: Math.max(0, off.part - dt / 0.9) };
        last = where(state, at);
        return "";
      }
      if (out !== null && seconds - since < doorLength) return out.id;
      const near =
        state.level > 0 ? null : town.parked.beside(state, at.x, at.z);
      if (near !== null && near.id !== door?.id)
        door = { id: near.id, part: before, ride: near.ride };
      if (door !== null) {
        door.part = Math.min(
          1,
          door.part + (near?.id === door.id ? 1.9 : -3) * dt,
        );
        if (door.part < before) door = null;
      }
      return door?.id ?? "";
    },
    where,
  };
}
