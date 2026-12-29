import { Group, Matrix4, Mesh, PlaneGeometry, type Object3D } from "three";

import { bazaar, caveSites } from "../rules/caves.ts";
import type { DayState } from "../rules/types.ts";
import { buildLooked } from "./actor.ts";
import { painted } from "./signs/neon-board.ts";
import { metres } from "./city.ts";
import { caveFloor } from "./hill.ts";
import { bandLooks, gangLook } from "./looks.ts";
import { caveRock, clusters, drips } from "./cave-shell.ts";
import { earthen } from "./ground/earth.ts";
import { scanned } from "./ground/scan.ts";
import { many, one, type Placed } from "./kit/kit.ts";
import { softBox } from "./kit/matte.ts";

// Underground (`rules/caves.ts`): the crystal caves going down from their mouth in the island's south-east corner, a hollow in dark rock
// (`cave-shell.ts`) hung with dripstone and lined with crystals that light it (quartz, diamond, amethyst, emerald and rose), down to the
// Underground Bazaar's hall: lanterns, stalls, patrons who turn to stare at whoever comes in the back way, the guard at the back door
// and the main stairs up. On the island: the caves' rock mouth with crystals glinting inside, the bazaar's lantern sign over its stairs on
// The Shaft's street, and the Light Re-emitter's ring of light by the Ice Runner. It reads the day and decides nothing.
export interface Caves {
  readonly root: Group;
  show(day: DayState | null, seconds: number): void;
}

export function buildCaves(): Caves {
  const root = new Group();
  root.name = "caves";
  // Rough rock, taking the light of the crystals by it.
  const rock = earthen("rock");
  rock.color.set("#ffffff");
  rock.vertexColors = true;
  const hollow = new Mesh(caveRock(), rock);
  hollow.name = "cave-rock";
  const crystals = new Group();
  crystals.name = "cave-crystals";
  crystals.add(
    many("crystals-a", clusters(false), false, 75),
    many("crystals-b", clusters(true), false, 75),
  );
  root.add(hollow, crystals, many("dripstone", drips(), false, 75));
  // The bazaar: lanterns over the stalls, the main stairs up the east wall, the guards at the back door and the patrons who stare.
  const [bx0, bx1, bz0, bz1] = [
    metres(bazaar.x0),
    metres(bazaar.x1),
    metres(bazaar.z0),
    metres(bazaar.z1),
  ];
  const deep = caveFloor(bx0 + 1);
  root.add(
    many(
      "lantern",
      Array.from({ length: 10 }, (_, k): Placed => [
        new Matrix4()
          .makeScale(2.4, 2.4, 2.4)
          .setPosition(
            bx0 + 6 + (k % 5) * 11,
            deep + 3.9,
            bz0 + 25 + Math.floor(k / 5) * 30,
          ),
        k % 2 === 0 ? "#ffb000" : "#ff6fb5",
      ]),
      false,
      75,
    ),
  );
  const market: Placed[] = [];
  for (const site of caveSites.filter(({ id }) => id.startsWith("trader-"))) {
    const [x, z] = [metres(site.x), metres(site.z)];
    const away = z < (bz0 + bz1) / 2 ? -1 : 1;
    market.push([
      new Matrix4()
        .makeRotationY(away < 0 ? 0 : Math.PI)
        .setPosition(x, deep, z + away * 1.6),
      site.id === "trader-gems"
        ? "#1fae86"
        : site.id === "trader-crystals"
          ? "#8b5cf6"
          : "#e0a020",
    ]);
  }
  root.add(many("stall", market, false, 60));
  // Worn stone, eight steps of it.
  for (let step = 0; step < 8; step += 1) {
    const stone = new Mesh(softBox(0.62, 1 + step, 4), scanned("concrete"));
    stone.position.set(
      bx1 - 1 - step * 0.5,
      deep + 0.5 + step * 0.5,
      (bz0 + bz1) / 2,
    );
    root.add(stone);
  }
  const watchers = [gangLook, ...bandLooks].map((look, index) => {
    const patron = buildLooked(look, `bazaar-${String(index)}`);
    patron.root.position.set(
      index === 0 ? bx0 + 1.5 : bx0 + 8 + index * 6,
      deep,
      index === 0 ? (bz0 + bz1) / 2 + 2 : bz0 + 20 + (index % 2) * 40,
    );
    root.add(patron.root);
    return patron;
  });
  // On the island: the caves' mouth, the bazaar's sign, and the Light Re-emitter's ring.
  const at = (id: string): [number, number] => {
    const site = caveSites.find((one) => one.id === id);
    return [metres(site?.x ?? 0), metres(site?.z ?? 0)];
  };
  const put = (thing: Object3D, x: number, y: number, z: number): void => {
    thing.position.set(x, y, z);
    root.add(thing);
  };
  const [mx, mz] = at("cave-mouth");
  put(one("cavemouth"), mx + 0.6, 0, mz - 0.8);
  const [sx, sz] = at("bazaar-stairs");
  put(one("bazaarstair"), sx, 0, sz - 2.8);
  put(
    new Mesh(
      new PlaneGeometry(2.6, 0.52),
      painted("UNDERGROUND BAZAAR", "#ffb000", 5),
    ),
    sx,
    2.75,
    sz - 0.78,
  );
  const [ex, ez] = at("emitter");
  const ring = one("emitterring");
  ring.name = "light-re-emitter";
  put(one("emitter"), ex, 0, ez - 1.8);
  put(ring, ex, 1.75, ez - 1.8);
  let last = 0;
  return {
    root,
    show(day, seconds) {
      const dt = Math.min(0.1, Math.max(0, seconds - last));
      last = seconds;
      root.visible = day !== null;
      if (day === null) return;
      ring.rotation.y = seconds * 1.5;
      ring.scale.setScalar(1 + Math.sin(seconds * 3) * 0.06);
      // Heads turn toward whoever came in the back way, until they are walked up and out.
      const stared =
        day.done.includes("bazaar-back") && !day.done.includes("kicked-out");
      for (const patron of watchers) {
        if (stared)
          patron.root.lookAt(
            metres(day.x),
            patron.root.position.y,
            metres(day.z),
          );
        patron.move(0, seconds, dt, stared);
      }
    },
  };
}
