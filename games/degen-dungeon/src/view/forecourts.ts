import { Group } from "three";

import { rooms } from "../rules/rooms.ts";
import type { DayState } from "../rules/types.ts";
import { single } from "./kit/kit.ts";
import { kitMaterial } from "./kit/material.ts";
import { carInTraffic, paintOf } from "./kits.ts";
import { pumpOffset, pumpPeriod, pumps } from "./shop-plans.ts";
import { frameOf, front } from "./shop-frame.ts";

// The Silky forecourts in use: at each pump a car pulls in off the street, stands while its driver fills it up (`shop-plans.ts` puts the
// driver by the hose), and pulls out again, each pump on its own beat, so a station always has someone filling up or about to. Drawn only
// near the hero. Nothing here touches the rules.
export interface Forecourts {
  readonly root: Group;
  show(state: DayState | null, seconds: number): void;
}

const ease = (part: number): number => part * part * (3 - 2 * part);

// Where a car is along its pump's lane (metres across the forecourt from the pump), or null while the pump stands empty.
export function carAt(seconds: number, offset: number): number | null {
  const now = (((seconds - offset) % pumpPeriod) + pumpPeriod) % pumpPeriod;
  if (now < 4) return -14 * (1 - ease(now / 4));
  if (now < 28) return 0;
  if (now < 32) return 16 * ease((now - 28) / 4);
  return null;
}

export function buildForecourts(): Forecourts {
  const root = new Group();
  root.name = "forecourts";
  const cars = rooms
    .filter(({ kind }) => kind === "gas")
    .flatMap((room, station) =>
      pumps.map((u, pump) => {
        const salt = 300 + station * 2 + pump;
        const kind = carInTraffic(salt);
        const paint = kitMaterial();
        paint.color.set(paintOf(kind, salt));
        const car = single(kind, paint);
        car.name = `pump-car-${String(station)}-${String(pump)}`;
        root.add(car);
        return { car, paint, offset: pumpOffset(station, pump), room, u };
      }),
    );
  return {
    root,
    show(state, seconds) {
      for (const { car, offset, paint, room, u } of cars) {
        const { toX, toZ } = frameOf(room);
        const along = carAt(seconds, offset);
        const near =
          state !== null &&
          Math.abs(toX(u) - state.x / 100) < 120 &&
          Math.abs(toZ(front) - state.z / 100) < 120;
        car.visible = near && along !== null;
        if (!car.visible) continue;
        car.position.set(toX(u + (along ?? 0)), 0, toZ(front + 6.2));
        car.rotation.y = Math.PI / 2;
        paint.userData.roll.value = along ?? 0;
      }
    },
  };
}
