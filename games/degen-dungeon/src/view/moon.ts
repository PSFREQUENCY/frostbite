import {
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  Matrix4,
  Vector3,
  AdditiveBlending,
  type Object3D,
} from "three";

import {
  launchpad,
  moon,
  moonPad,
  shotWindow,
  shuttleBooth,
} from "../rules/constants.ts";
import { painted } from "./signs/neon-board.ts";
import { earthSkin } from "./earth.ts";
import { earthen } from "./ground/earth.ts";
import { hash } from "./hash.ts";
import { many, one, type Placed } from "./kit/kit.ts";
import { matte, softBox } from "./kit/matte.ts";

// The colony on the moon, far east of the island where the shuttle sets down: grey ground pocked with craters, glass domes with green
// inside and lights round their rims, solar panels, a rover, the shuttle on its pad, the colony's own flag, and Earth hanging in a black
// sky. Back home, a booth and a sign at the foot of Moon Tower sell the seats. The hero wears a helmet up here.
export interface Moon {
  // Whether a point (metres) is on the moon, for the sky and the helmet.
  on(x: number, z: number): boolean;
  readonly root: Group;
  // Where the hero is (metres), the clock, and the day's tick (a rocket goes up from the launchpad at every launch).
  show(x: number, z: number, seconds: number, tick?: number): void;
  // Puts the helmet on a body of a height (metres), or takes it off.
  wear(body: { readonly root: Object3D } | null, tall: number): void;
}

const [x0, x1, z0, z1] = [
  moon.x0 / 100,
  moon.x1 / 100,
  moon.z0 / 100,
  moon.z1 / 100,
];
const toon = (colour: string): MeshStandardMaterial => matte({ color: colour });

export function buildMoon(): Moon {
  const root = new Group();
  root.name = "moon";
  root.visible = false;
  const dust = earthen("dust");
  const ground = new Mesh(new CircleGeometry(160, 64), dust);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const scattered = (
    index: number,
    salt: number,
    wide: number,
    high: number,
    clear = 0,
  ): Matrix4 | null => {
    const x = x0 - 30 + hash(index, salt, 4) * 180;
    const z = z0 - 30 + hash(index, salt + 1, 4) * 180;
    // Clear of the pad, where everyone comes in.
    if (Math.hypot(x - moonPad.x / 100, z - moonPad.z / 100) < clear)
      return null;
    return new Matrix4()
      .makeRotationY(index)
      .scale(new Vector3(wide, high, wide))
      .setPosition(x, 0, z);
  };
  const spread = (list: readonly (Matrix4 | null)[], paint: string): Placed[] =>
    list.flatMap((at) => (at === null ? [] : [[at, paint] as const]));
  const craters = many(
    "crater",
    spread(
      Array.from({ length: 60 }, (_, k) => {
        const size = 1.5 + hash(k, 1, 4) * 6;
        return scattered(k, 2, size, 1 + size * 0.45, 10 + size);
      }),
      "#ffffff",
    ),
    false,
    400,
  );
  craters.name = "craters";
  const stones = many(
    "rock-b",
    spread(
      Array.from({ length: 90 }, (_, k) => {
        const size = 0.2 + hash(k, 9, 4) ** 3 * 2.2;
        return scattered(k, 12, size, size, 8);
      }),
      "#ffffff",
    ),
    false,
    260,
  );
  root.add(ground, craters, stones);
  for (const [dx, dz, r] of [
    [-30, -45, 14],
    [-6, -50, 10],
    [-36, -20, 9],
  ] as const) {
    const dome = one("moondome", "#ffffff", true);
    dome.scale.setScalar(r);
    dome.position.set(moonPad.x / 100 + dx, 0, moonPad.z / 100 + dz);
    root.add(dome);
  }
  const panels = many(
    "solarpanel",
    Array.from({ length: 12 }, (_, k): Placed => [
      new Matrix4().makeTranslation(
        x0 + 8 + (k % 6) * 5,
        0,
        z0 + 70 + Math.floor(k / 6) * 7,
      ),
      "#ffffff",
    ]),
    false,
    300,
  );
  panels.name = "solar-panels";
  const shuttle = one("shuttle");
  shuttle.name = "shuttle";
  shuttle.position.set(moonPad.x / 100 + 7, 0, moonPad.z / 100);
  const rover = one("rover");
  rover.name = "rover";
  const flag = new Mesh(
    softBox(3, 1.8, 0.05),
    painted("DUN COLONY", "#ffd166", 1.67),
  );
  flag.position.set(moonPad.x / 100 - 12, 4, moonPad.z / 100 - 4);
  const pole = new Mesh(
    new CylinderGeometry(0.06, 0.06, 5, 16),
    toon("#c0c6d0"),
  );
  pole.position.set(flag.position.x - 1.5, 2.5, flag.position.z);
  const earth = new Mesh(new SphereGeometry(18, 64, 48), earthSkin());
  earth.name = "earth";
  root.add(panels, shuttle, rover, flag, pole, earth);
  // The moonshot launchpad beside it: a round kiosk, and a little rocket that goes up at every launch.
  const kiosk = one("ticketbooth", "#ffffff", true);
  kiosk.position.set(launchpad.x / 100 + 1.6, 0, launchpad.z / 100 - 1.9);
  const rocket = one("minirocket");
  rocket.name = "launch-rocket";
  const flame = new Mesh(
    new ConeGeometry(0.24, 1.5, 20, 6, true),
    new MeshBasicMaterial({
      blending: AdditiveBlending,
      color: "#ffb35a",
      depthWrite: false,
      transparent: true,
    }),
  );
  flame.rotation.x = Math.PI;
  flame.position.y = -2.1;
  rocket.add(flame);
  root.add(kiosk, rocket);
  // Back on the island: the booth and its sign under Moon Tower.
  const booth = one("ticketbooth", "#ffffff", true);
  booth.position.set(shuttleBooth.x / 100 - 1.6, 0, shuttleBooth.z / 100 - 1.9);
  const sign = new Mesh(
    softBox(3.6, 1.2, 0.12),
    painted("SHUTTLE TO THE COLONY", "#5beac6", 3),
  );
  sign.position.set(
    shuttleBooth.x / 100 - 1.6,
    3.9,
    shuttleBooth.z / 100 - 1.9,
  );
  root.add(booth, sign);
  const helmet = new Mesh(
    new SphereGeometry(0.3, 20, 14),
    new MeshBasicMaterial({
      color: "#bfe9ff",
      depthWrite: false,
      opacity: 0.35,
      transparent: true,
    }),
  );
  helmet.name = "helmet";
  root.add(helmet);
  return {
    wear(body, tall) {
      helmet.visible = body !== null;
      if (body === null) return;
      helmet.position.copy(body.root.position);
      helmet.position.y += tall * 0.86;
      helmet.scale.setScalar(tall / 1.7);
    },
    on: (x, z) => x >= x0 - 40 && x <= x1 + 40 && z >= z0 - 40 && z <= z1 + 40,
    root,
    show(x, z, seconds, tick = 0) {
      // (Far off the island, and the caves further still: seen only from itself.)
      root.visible = x > 900 && x < 1_190;
      const since = (tick % shotWindow) / 30;
      rocket.position.set(
        launchpad.x / 100 + 1.6,
        5 + (since < 6 ? since * since * 4 : -40),
        launchpad.z / 100 - 1.9,
      );
      rocket.visible = since < 6;
      rover.position.set(
        x0 + 60 + Math.sin(seconds * 0.15) * 30,
        0,
        z0 + 40 + Math.cos(seconds * 0.15) * 20,
      );
      rover.rotation.y = seconds * 0.15 + Math.PI / 2;
      earth.position.set(x + 160, 120, z - 260);
      earth.rotation.y = seconds * 0.02;
    },
  };
}
