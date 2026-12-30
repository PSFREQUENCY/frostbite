import { InstancedMesh, Matrix4, PerspectiveCamera, type Scene } from "three";
import { describe, expect, it, vi } from "vitest";

import { questAt } from "../src/quest.ts";
import { moonPad, nightTick, waterline } from "../src/rules/constants.ts";
import { dashCar, stages } from "../src/rules/course.ts";
import { spotNamed, spots } from "../src/rules/places.ts";
import type { DayState } from "../src/rules/types.ts";
import { buildParked } from "../src/view/parked.ts";
import type { Stage } from "../src/view/stage.ts";
import { lanternShot, timeOf, buildTown } from "../src/view/town.ts";
import { busy } from "../src/view/traffic.ts";
import { createWorldView } from "../src/view/world-view.ts";
import { started } from "./support/replay.ts";
import { slow } from "./support/slow.ts";

const car = spots.find((spot) => spot.kind === "parked" && spot.ride === "car");

describe("the time of day", () => {
  it("runs the sun from morning to dusk by the clock, and is night from the lantern hour, with rush hours in the traffic", () => {
    expect(timeOf(0)).toEqual({ along: 0, dark: 0 });
    expect(timeOf(nightTick).dark).toBe(1);
    expect(timeOf(nightTick * 0.9).dark).toBeGreaterThan(0);
    expect(timeOf(nightTick * 0.5).along).toBe(0.5);
    expect(busy(0, 0)).toBeGreaterThan(busy(0.25, 0));
    expect(busy(0.5, 0)).toBeGreaterThan(busy(0.5, 1));
  });
});

describe("where to go next", () => {
  it("points at today's quest: the first morning's three, the second day's three, the story's beat, the Dash's arch and gates, the crew, the newbie, home for the drain, and the beach", () => {
    const morning = started(1, 7, 1);
    expect(questAt(morning)).toEqual(spotNamed("frost"));
    const heard = { ...morning, done: ["speech"] };
    expect(questAt(heard)).toEqual(spotNamed("wallet"));
    const found = { ...morning, done: ["speech", "wallet-found"] };
    expect(questAt(found)).toEqual(spotNamed("pearl"));
    const given = { ...morning, done: [...found.done, "wallet-returned"] };
    expect(questAt(given)).toEqual(spotNamed("faucet"));
    // Home to bed once the rent is paid, the landlord first while it is owed or the hero is locked out.
    expect(questAt({ ...given, paper: 1 })).toEqual(spotNamed("landlord-7"));
    const paid = { ...given, done: [...given.done, "rent-paid"], paper: 1 };
    expect(questAt(paid)).toEqual(spotNamed("home-7"));
    const out = { ...given, done: [...given.done, "evicted"], paper: 1 };
    expect(questAt(out)).toEqual(spotNamed("landlord-7"));
    expect(questAt({ ...out, drain: 4 })).toEqual(spotNamed("landlord-7"));
    const back = { ...out, done: [...out.done, "rent-paid", "back-in"] };
    expect(questAt(back)).toEqual(spotNamed("home-7"));
    // The second day's rent can be paid at once, and is what comes first; and then the day.
    expect(questAt(started(1, 7, 2))).toEqual(spotNamed("landlord-7"));
    const gig = { ...started(1, 7, 2), done: ["rent-paid"] };
    expect(questAt(gig)).toMatchObject({ kind: "gig" });
    expect(questAt({ ...gig, parcel: "faucet" })).toEqual(spotNamed("faucet"));
    expect(questAt({ ...gig, gigs: 1 })).toMatchObject({ kind: "stop" });
    expect(questAt({ ...gig, gigs: 1, rides: 1 })).toEqual(spotNamed("chart"));
    const night = { ...started(1, 7, 6), beat: 1, done: ["rent-paid"] };
    expect(questAt(night)).toEqual(spotNamed("dash"));
    // On a run: the next gate, and the Dash car before the drive.
    expect(questAt({ ...night, dash: 1 })).toEqual(stages[0]);
    expect(questAt({ ...night, dash: 7 })).toEqual(dashCar);
    expect(questAt({ ...night, dash: 7, ride: "car" })).toEqual(stages[6]);
    expect(questAt(started(1, 7, 7))).toMatchObject({ kind: "recruit" });
    expect(questAt({ ...morning, drain: 1 })).toEqual(spotNamed("home-7"));
    expect(questAt({ ...morning, gate: 1 })).toEqual({
      x: expect.any(Number),
      z: waterline,
    });
    expect(questAt({ ...started(3, 7, 3) })).not.toBeNull();
    expect(questAt({ ...morning, loop: 1 })).not.toBeNull();
    expect(questAt({ ...morning, ended: true })).toBeNull();
  });
});

describe("the street", () => {
  it("takes a car from its kerb, keeps its door to the pavement, and leaves it where the hero steps off", () => {
    if (car === undefined) throw new Error("no parked car");
    const parked = buildParked();
    const day = started(1, 7, 3);
    parked.show(day, 10, 10, 0);
    // Its driver's door opens for the hero coming up to it, and for nobody across the street.
    const kerb = parked.standsAt(car.id);
    if (kerb === undefined) throw new Error("not parked");
    const door = [
      kerb.x + Math.cos(kerb.turn) * 1.45,
      kerb.z - Math.sin(kerb.turn) * 1.45,
    ] as const;
    expect(parked.beside(day, ...door)?.id).toBe(car.id);
    expect(parked.beside(day, door[0] + 9, door[1] + 9)?.id).not.toBe(car.id);
    const taken = { ...day, done: [car.id], ride: "car" as const, tick: 30 };
    parked.show(taken, 10, 10, 0);
    expect(parked.beside(taken, ...door)?.id).not.toBe(car.id);
    const stepped = {
      ...taken,
      left: [{ id: car.id, ride: "car" as const, x: 2_000, z: 2_000 }],
      ride: "foot" as const,
      x: 2_000,
      z: 2_000,
    };
    parked.show(stepped, 20, 20, 0);
    expect(parked.leftAt(car.id)?.z).toBeCloseTo(21.35);
    expect(parked.leftAt("nobody")).toBeUndefined();
    parked.show(stepped, 25, 25, 1, car.id);
    parked.show({ ...stepped, left: [] }, 25, 25, 1);
    expect(parked.leftAt(car.id)).toBeUndefined();
    parked.show(stepped, 20, 20, 0);
    // Some car stands just where it was left.
    const matrix = new Matrix4();
    const places: number[] = [];
    parked.root.traverse((part) => {
      if (!(part instanceof InstancedMesh)) return;
      for (let k = 0; k < part.count; k += 1) {
        part.getMatrixAt(k, matrix);
        places.push(
          Math.hypot(
            (matrix.elements[12] ?? 0) - 20,
            (matrix.elements[14] ?? 0) - 21.35,
          ),
        );
      }
    });
    expect(Math.min(...places)).toBeLessThan(0.1);
    expect(parked.paintOf(car.id)).toMatch(/^#/u);
  });

  it(
    "lights the night, lifts the lanterns and the hero's own, and points the camera up after it",
    () => {
      const town = buildTown();
      const night = { ...started(1, 7, 3), tick: nightTick };
      town.idle(1);
      town.show(night, 300, 60, 0, 1, 0.016);
      expect(town.lantern(1)).toBeNull();
      town.write("to the moon");
      town.show({ ...night, wish: 2 }, 300, 60, 0, 2, 0.016);
      expect(town.root.getObjectByName("my-lantern")?.visible).toBe(true);
      town.show({ ...night, wish: 2 }, 300, 60, 0, 3, 0.016);
      expect(town.lantern(3)?.[1]).toBeGreaterThan(1.6);
      expect(town.lantern(2 + lanternShot + 1)).toBeNull();
      expect(town.root.getObjectByName("lantern-sky")?.parent?.visible).toBe(
        true,
      );
    },
    slow,
  );
});

describe("the world view's extras", () => {
  const draw = vi.fn<(scene: Scene) => void>();
  const stage: Stage = {
    camera: new PerspectiveCamera(),
    draw,
    snap: () => null,
  };
  const part = (name: string) => draw.mock.lastCall?.[0].getObjectByName(name);

  it("jumps, writes the lantern, turns the camera behind a walker, and puts a helmet on the moon", () => {
    const view = createWorldView(stage);
    // Out on the street, up the map from the loft's door.
    const day = { ...started(1, 7, 3), dir: 0, x: 18_000, z: 15_000 };
    view.day(day, 1, 0.016, false);
    const yaw = view.yaw();
    view.jump();
    for (let frame = 0; frame < 30; frame += 1)
      view.day(day, 1 + frame * 0.05, 0.05, false);
    expect(view.yaw()).not.toBe(yaw);
    view.write("gm");
    view.day({ ...day, tick: nightTick, wish: 1 }, 3, 0.016, false);
    view.day({ ...day, tick: nightTick, wish: 1 }, 4, 0.016, false);
    expect(part("my-lantern")?.visible).toBe(true);
    const moon: DayState = { ...day, x: moonPad.x, z: moonPad.z - 600 };
    view.day(moon, 5, 0.016, false);
    expect([part("helmet")?.visible, part("town")?.visible]).toEqual([
      true,
      false,
    ]);
    // Crawling is the body's own joints, not a body tipped over: the root stays upright and the spine leans flat.
    view.day({ ...day, gait: 3, dir: -1 }, 6, 0.016, false);
    const turns: number[] = [];
    part("hero-7")?.traverse((one) => turns.push(one.rotation.x));
    expect([part("hero-7")?.rotation.x, Math.max(...turns)]).toEqual([
      0,
      expect.any(Number),
    ]);
    expect(Math.max(...turns)).toBeGreaterThan(1.2);
  });
});
