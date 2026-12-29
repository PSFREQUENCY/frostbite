import { CylinderGeometry, Group, Mesh, PlaneGeometry } from "three";

import { nextStop, stopAt } from "../rules/business.ts";
import type { DayState } from "../rules/types.ts";
import { boroughs, loop } from "../rules/world.ts";
import { painted } from "./signs/neon-board.ts";
import { deckHeight } from "./lift.ts";
import { sharedKit, single } from "./kit/kit.ts";
import { matte } from "./kit/matte.ts";

// The Green Line's stations and the hero's own ride on it (`rules/business.ts`): at every stop a glass lift tube from the pavement up to a
// glass station round the rails, with the line's name and the borough's on a sign by its door; and while the hero rides, a car of
// their own with glass sides, waiting at the station while the lift goes up, then running along the rails with the hero inside, to wait
// at the next station while the lift comes down.
export interface Train {
  readonly root: Group;
  show(state: DayState | null, seconds: number): void;
}

// One station: the lift tube up to the glass hall round the rails (`kit/`), the lift's cab, and the sign by its door.
function buildStation(borough: number): Group {
  const station = new Group();
  station.name = `station-${String(borough)}`;
  const cab = new Mesh(
    new CylinderGeometry(1.3, 1.3, 0.12, 28),
    matte({ color: "#dfe3e4", roughness: 0.4 }),
  );
  cab.name = "lift-cab";
  const sign = new Mesh(
    new PlaneGeometry(3, 1),
    painted(`GREEN LINE · ${boroughs[borough] ?? ""}`, "#3df08e", 3),
  );
  sign.position.set(0, 3.3, 1.52);
  station.add(single("station", sharedKit().solid), cab, sign);
  return station;
}

export function buildTrain(): Train {
  const root = new Group();
  root.name = "train";
  const platforms = new Group();
  const stations = loop.map((borough) => {
    const station = buildStation(borough);
    const at = stopAt(borough);
    station.position.set(at.x / 100, 0, at.z / 100);
    // The glass room runs along the rails the train leaves on: east-west on the north and south of the loop, north-south on its sides.
    const next = stopAt(nextStop(borough));
    const across = Math.abs(next.x - at.x) > Math.abs(next.z - at.z);
    station.rotation.y = across ? Math.PI / 2 : 0;
    platforms.add(station);
    return station;
  });
  root.add(platforms);
  // The hero's car is open to the sky, so the ride can be seen.
  const car = single("ridecar", sharedKit().solid);
  car.name = "rider-car";
  root.add(car);
  return {
    root,
    show(state, seconds) {
      const line = state?.line ?? null;
      car.visible = state !== null && line !== null;
      // Every lift cab bobs at the bottom; the one the hero rides goes up and down with them.
      for (const station of stations) {
        const cab = station.getObjectByName("lift-cab");
        if (cab !== undefined) cab.position.y = 0.22 + Math.sin(seconds) * 0.02;
      }
      if (state === null || line === null) return;
      const to = stopAt(line.to);
      const turn = Math.atan2(to.x - line.from.x, to.z - line.from.z);
      car.position.set(state.x / 100, deckHeight + 0.02, state.z / 100);
      car.rotation.y = turn;
    },
  };
}
