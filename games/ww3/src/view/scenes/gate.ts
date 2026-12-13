import {
  AdditiveBlending,
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  TorusGeometry,
} from "three";

import { clay, metal } from "../clay.ts";
import { createCave, gateScale } from "./gate-cave.ts";
import { holoAt } from "./gate-path.ts";
import { createSymbols, span, top } from "./gate-symbols.ts";
import { createSpark, type SparkMoment } from "./spark.ts";
import { createHologram } from "./hologram.ts";

// The Fate Gate: a huge arched gate of gold-banded stone in a cyber cave (`gate-cave.ts`), twenty-one symbols set round its arch and
// down its pillars (`gate-symbols.ts`), so big a person walking up to it comes no higher than its lowest symbol. The symbols sleep dark
// until the way in wakes them; the one the player is on bulges out; when fate is asked the doors swing open on a flood of light and the
// wrestler fate has picked walks out of it.

export interface GateMoment {
  // The symbol picked out (-1 for none), and how far open the doors are (0 to 1).
  readonly hover: number;
  readonly open: number;
  // How far the hologram over the player has opened out (0 to 1), and where the spark is (null when it is gone).
  readonly holo: number;
  readonly spark: SparkMoment | null;
  // How far the symbols have come to life (0 to 1), and seconds since fate was asked (below 0 before).
  readonly wake: number;
  readonly picked: number;
}

export interface Gate {
  readonly group: Group;
  update(time: number, now: GateMoment): void;
}

export function createGate(): Gate {
  const outer = new Group();
  const hologram = createHologram();
  const cave = createCave();
  const spark = createSpark();
  outer.add(cave.group, hologram.group, spark.group);
  const group = new Group();
  group.scale.setScalar(gateScale);
  outer.add(group);
  const stone = clay("#4a3a5a", { prints: 0.08 });
  const gold = metal("#f2c74a");
  const symbols = createSymbols(group);
  for (const side of [-1, 1]) {
    const pillar = new Mesh(new BoxGeometry(1.7, top, 1.7), stone);
    pillar.position.set(side * span, top / 2, -4);
    pillar.castShadow = true;
    group.add(pillar);
  }
  const arch = new Mesh(new TorusGeometry(span, 0.85, 10, 32, Math.PI), stone);
  arch.position.set(0, top, -4);
  group.add(arch);
  const band = new Mesh(new TorusGeometry(span, 0.16, 8, 32, Math.PI), gold);
  band.position.set(0, top, -3.15);
  group.add(band);
  // The light behind the doors.
  const light = new Mesh(
    new PlaneGeometry(span * 1.7, top + span),
    new MeshBasicMaterial({
      blending: AdditiveBlending,
      color: "#ffe9b0",
      depthWrite: false,
      fog: false,
      transparent: true,
    }),
  );
  light.position.set(0, (top + span) / 2, -4.6);
  group.add(light);
  const leaf = span - 0.85;
  const doors = [-1, 1].map((side) => {
    const hinge = new Group();
    hinge.position.set(side * leaf, 0, -4);
    const door = new Mesh(
      new BoxGeometry(leaf, top + span * 0.8, 0.35),
      metal("#5a4a2a"),
    );
    door.position.set((-side * leaf) / 2, (top + span * 0.8) / 2, 0);
    door.castShadow = true;
    hinge.add(door);
    for (let stud = 0; stud < 4; stud += 1) {
      const bar = new Mesh(new BoxGeometry(leaf * 0.9, 0.18, 0.1), gold);
      bar.position.set((-side * leaf) / 2, 1.6 + stud * 2.4, 0.22);
      hinge.add(bar);
    }
    group.add(hinge);
    return { hinge, side };
  });
  return {
    group: outer,
    update(time, now) {
      const { holo, hover, open, picked, wake } = now;
      cave.update(time);
      spark.update(now.spark, time);
      hologram.update(
        time,
        {
          burst: open,
          shown: holo,
          swell: Math.max(0, Math.min(1, picked / 0.5)),
          symbol: Math.max(0, hover),
        },
        holoAt,
      );
      for (const { hinge, side } of doors)
        hinge.rotation.y = side * open * 1.35;
      light.material.opacity = 0.15 + open * 0.85;
      symbols.update(time, { hover, picked, wake });
    },
  };
}

export { gateScale } from "./gate-cave.ts";
