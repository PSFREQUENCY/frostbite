import { Group, Vector3 } from "three";
import { describe, expect, it, vi } from "vitest";

import type { DayState } from "../src/rules/types.ts";
import { buildActor } from "../src/view/actor.ts";
import { seatAngles } from "../src/view/seat-pose.ts";
import { modelFor } from "../src/view/kits.ts";
import { placeCast } from "../src/view/lead.ts";
import { buildParked, type Parked } from "../src/view/parked.ts";
import type { Rides } from "../src/view/rides.ts";
import { buildRides } from "../src/view/rides.ts";
import { createRiding } from "../src/view/riding.ts";
import {
  doored,
  doorLength,
  fitIn,
  seatsOn,
  swing,
  through,
} from "../src/view/seats.ts";
import type { Town } from "../src/view/town.ts";
import { started } from "./support/replay.ts";

const at = { heading: 0, x: 10, y: 0, z: 20 };
const riding = (ride: DayState["ride"], crew: number[] = []): DayState => ({
  ...started(1, 6, 3),
  crew,
  dir: 0,
  ride,
  rideId: `${ride}-1`,
});

describe("riding", () => {
  it("sits a rider astride and pedalling, astride on pegs, in a seat, or standing on a deck", () => {
    const pedal = [0, 1].map((side) => seatAngles("pedal", side, 0.3));
    expect(pedal[0]?.hip).not.toBeCloseTo(pedal[1]?.hip ?? 0);
    expect(seatAngles("seat", 0, 0).hip).toBeLessThan(-1.3);
    expect(seatAngles("saddle", 1, 0).knee).toBeGreaterThan(1.5);
    expect(seatAngles("deck", 0, 0).hip).toBeLessThan(0);
    expect(seatAngles("deck", 1, 0).hip).toBeGreaterThan(0);
    // And so does a hero: bent at the hip in a seat, straight on foot.
    const hero = buildActor(6);
    const thigh = (): number =>
      hero.root.getObjectByName("leg.L")?.rotation.x ?? 0;
    hero.move(0, 1, 0.03);
    const standing = thigh();
    hero.seat("seat");
    hero.move(0, 1.1, 0.03);
    expect(thigh()).toBeLessThan(standing - 0.6);
    expect(hero.hip()).toBeGreaterThan(0.4);
  });

  it("seats the hero and crew on a ride with room, and runs the rest alongside", () => {
    const motion = (hop: number) => ({
      air: -1,
      dt: 0.016,
      hop,
      seconds: 1,
      way: "upright" as const,
    });
    const cast = [6, 7, 8].map((hero) => buildActor(hero));
    const put = (ride: DayState["ride"], crew: number[]) => {
      const state = { ...riding(ride, crew), hero: 0 };
      placeCast(cast, state, at, motion(0));
      return cast.map((actor) => actor.root.position.clone());
    };
    const [hero, mate] = put("bike", [1]);
    expect(
      Math.hypot((mate?.x ?? 0) - at.x, (mate?.z ?? 0) - at.z),
    ).toBeGreaterThan(1);
    expect(hero?.y).toBeGreaterThan(-0.5);
    const car = put("car", [1, 2]);
    expect(
      car.every((one) => Math.hypot(one.x - at.x, one.z - at.z) < 1.2),
    ).toBe(true);
    expect(put("boat", [1])[1]?.y).toBeCloseTo(0.7);
    const walking = { ...riding("foot", [1]), hero: 0 };
    placeCast(cast, walking, at, motion(0.5));
    expect(cast[0]?.root.position.y).toBeCloseTo(0.5);
    // Up a wall the hero climbs alone: the crew stay on the street below.
    placeCast(cast, walking, { ...at, y: 5.6 }, { ...motion(0), way: "hang" });
    expect([cast[0]?.root.position.y, cast[1]?.root.position.y]).toEqual([
      5.6, 0,
    ]);
    expect(seatsOn("van", "van-1").length).toBeGreaterThan(
      seatsOn("car", "car-1").length,
    );
    expect(seatsOn("scooter", "")[0]?.seat).toBe("deck");
  });

  it("swings a driver's door open and shut getting in, and again getting out on the ride left behind", () => {
    expect([
      doored("car"),
      doored("semi"),
      doored("bike"),
      doored("foot"),
    ]).toEqual([true, true, false, false]);
    expect([
      swing(-1),
      swing(0.1),
      swing(0.4),
      swing(0.85),
      swing(doorLength + 0.1),
    ]).toEqual([0, 0.4, 1, 1, 0]);
    expect([through(0), through(1.4)]).toEqual([0, 1]);
    // A tall one with horns is made to fit under the roof; on a bike there is none.
    const [seat] = seatsOn("car", "car-1");
    const [saddle] = seatsOn("moto", "");
    if (seat === undefined || saddle === undefined) throw new Error("no seat");
    expect(fitIn(seat, [1.6, 0.4, 0.5])).toBeLessThan(0.7);
    expect(fitIn(saddle, [1.6, 0.4, 0.5])).toBe(1);

    const show = vi.fn<Rides["show"]>();
    const kerb = { turn: 0, x: 6, z: 20 };
    let near: ReturnType<Parked["beside"]> = null;
    const parked = {
      beside: () => near,
      leftAt: (id: string) =>
        id === "car-1" ? { turn: 0, x: 3, z: 4 } : undefined,
      standsAt: (id: string) => (id === "car-1" ? kerb : undefined),
    } as unknown as Parked;
    const town = { paintOf: () => "#123456", parked } as unknown as Town;
    const ride = createRiding(
      { gone: () => 0, root: new Group(), show, tip: () => undefined },
      town,
    );
    const foot = riding("foot");
    const shown = (): readonly unknown[] => show.mock.lastCall ?? [];
    expect(ride.track(foot, at, 0, 0.1)).toBe("");
    ride.show(foot, at, 0);
    expect(shown()[0]).toBe("foot");
    expect(ride.boarding(foot, at, 5)).toBeNull();
    // Coming up to it, its door opens; walking off, it shuts again.
    near = { id: "car-1", ride: "car", x: 600, z: 2_000 };
    for (let k = 0; k < 10; k += 1) ride.track(foot, at, k / 10, 0.1);
    expect(ride.track(foot, at, 1, 0.1)).toBe("car-1");
    ride.show(foot, at, 1);
    expect([shown()[0], shown()[1], shown()[7]]).toEqual(["car", 6, 1]);
    near = null;
    for (let k = 0; k < 6; k += 1) ride.track(foot, at, 1.1, 0.1);
    expect(ride.track(foot, at, 2, 0.1)).toBe("");
    // Up a wall nothing opens for them.
    expect(ride.track({ ...foot, level: 1 }, at, 2, 0.1)).toBe("");
    // In through the door, still at the kerb, and out into the street once it is driven.
    near = { id: "car-1", ride: "car", x: 600, z: 2_000 };
    ride.track(foot, at, 2.5, 0.1);
    const car = { ...riding("car"), dir: -1 };
    expect(ride.track(car, at, 3, 0.1)).toBe("");
    expect(ride.boarding(car, at, 3.5)?.part).toBeGreaterThan(0);
    expect(ride.boarding(car, at, 9)).toBeNull();
    ride.show(car, at, 3.1);
    expect([shown()[0], shown()[1]]).toEqual(["car", 6]);
    ride.track({ ...car, dir: 0 }, at, 5, 2);
    expect(ride.where({ ...car, dir: 0 }, at)).toEqual(at);
    ride.show({ ...car, dir: 0 }, at, 5);
    expect([shown()[1], shown()[7]]).toEqual([10, 0]);
    // Out again: the town leaves out the one they stepped from until its door has shut.
    near = null;
    expect(ride.track(foot, at, 6, 0.1)).toBe("car-1");
    expect(ride.boarding(foot, at, 6.2)?.part).toBe(1);
    ride.show(foot, at, 6.6);
    expect([shown()[0], shown()[1], shown()[3]]).toEqual(["car", 3, 4]);
    expect(ride.track(foot, at, 9, 0.1)).toBe("");
    ride.show(foot, at, 9);
    expect(shown()[0]).toBe("foot");
    // A helicopter has no such door, and stands on no kerb.
    const heli = { ...car, ride: "heli" as const, rideId: "" };
    ride.track(heli, at, 10, 0.1);
    ride.show(heli, at, 10);
    expect([shown()[0], shown()[6], shown()[7]]).toEqual([
      "heli",
      undefined,
      0,
    ]);
    expect(ride.boarding(heli, at, 10)).toBeNull();
  });

  it("builds every ride with its own kit, a door on the ones with a driver's door, and parks them all", () => {
    const rides = buildRides();
    // Any car, its door shut or half open, in whatever paint, and the saucer turning under its rider.
    for (const kind of ["car", "semi", "bike", "saucer"] as const)
      for (const open of [0, 0.5]) {
        rides.show(kind, 2, 0, 2, 0.4, 2, "#ff00ff", open, `${kind}-2`);
        expect(rides.root.getObjectByName(kind)?.visible).toBe(true);
      }
    for (const kind of ["moto", "semi", "truck", "van"] as const) {
      expect(modelFor(kind)).toBeDefined();
      rides.show(kind, 1, 0, 1, 0, 1, undefined, 1);
      expect(rides.root.getObjectByName(kind)?.visible).toBe(true);
    }
    expect(
      rides.root.getObjectByName("van")?.getObjectByName("door-pivot")?.rotation
        .y,
    ).toBeCloseTo(-1.15);
    const parked = buildParked();
    expect(parked.root.getObjectByName("kerb-semi")).toBeDefined();
  });
});

describe("getting in and out", () => {
  const motion = { air: -1, dt: 0.016, hop: 0, seconds: 1 };
  const cast = [6, 7, 8].map((hero) => buildActor(hero));
  const from = { x: 13, z: 20 };

  it("walks the hero over to the driver's door and sits them down inside, the crew by the other doors", () => {
    const place = (part: number, walked: number) => {
      const state = { ...riding("car", [1, 2]), hero: 0 };
      placeCast(cast, state, at, {
        ...motion,
        boarding: { id: "car-1", part, ride: "car", walked, ...from },
        way: "upright",
      });
      return cast.map(({ root }) => root.position.clone());
    };
    const [start] = place(0, 0);
    expect([start?.x, start?.z]).toEqual([from.x, from.z]);
    const [door, mate] = place(0, 1);
    expect(
      Math.hypot((door?.x ?? 0) - at.x, (door?.z ?? 0) - at.z),
    ).toBeCloseTo(1.45);
    // The crew get in on the other side of the car.
    expect((door?.z ?? 0) > at.z).not.toBe((mate?.z ?? 0) > at.z);
    const [half] = place(0.7, 1);
    const [sat] = place(1, 1);
    const off = (one = start): number => Math.abs((one?.z ?? 0) - at.z);
    expect(off(half)).toBeLessThan(off(door));
    expect(off(sat)).toBeLessThan(off(half));
  });

  it("steps out onto the street beside the car, and out of a ride with no such seat simply stands", () => {
    const state = { ...riding("foot"), hero: 0 };
    const place = (part: number, ride: "car" | "heli") => {
      const [lead] = cast;
      if (lead === undefined) throw new Error("nobody");
      lead.root.position.set(0, 0, 0);
      placeCast(cast, state, at, {
        ...motion,
        boarding: { id: "car-1", part, ride, walked: 1, ...from },
        way: "upright",
      });
      return lead.root.position.clone();
    };
    expect(place(0, "car").distanceTo(new Vector3(at.x, 0, at.z))).toBeCloseTo(
      0,
    );
    expect(place(1, "car").z).not.toBeCloseTo(at.z);
    expect(place(1, "heli").toArray()).toEqual([0, 0, 0]);
  });
});
