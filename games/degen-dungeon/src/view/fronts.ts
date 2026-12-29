import { Group, Matrix4, Mesh, PlaneGeometry, Vector3 } from "three";

import { spotNamed } from "../rules/places.ts";
import { rooms } from "../rules/rooms.ts";
import { many, one, type Placed } from "./kit/kit.ts";
import { frameOf, front } from "./shop-frame.ts";
import { painted } from "./signs/neon-board.ts";

// What stands in front of the shops, all of it modelled (`kit/`): at every Silky a forecourt over the pavement, its canopy on two columns with
// a lit red edge and lamps underneath, two pumps on their island, and a sign on a post with the day's gas in gwei; and the ID kiosk, a
// photo booth with a curtain and a lit name. They read nothing and decide nothing.
export interface Fronts {
  readonly root: Group;
}

export function buildFronts(): Fronts {
  const root = new Group();
  root.name = "fronts";
  const canopies: Placed[] = [];
  const pumps: Placed[] = [];
  const posts: Placed[] = [];
  const price = painted("GAS 21 GWEI", "#ffd166", 2.4);
  for (const room of rooms.filter(({ kind }) => kind === "gas")) {
    const { toX, toZ } = frameOf(room);
    const turn = room.north ? Math.PI : 0;
    const out = front + 3.6;
    const at = (u: number, w: number): Matrix4 =>
      new Matrix4().makeRotationY(turn).setPosition(toX(u), 0, toZ(w));
    canopies.push([at(5.6, out), "#ffffff"]);
    for (const u of [3.4, 7.8]) pumps.push([at(u, out + 0.6), "#e63946"]);
    posts.push([
      new Matrix4()
        .makeRotationY(turn)
        .scale(new Vector3(0.72, 0.9, 1))
        .setPosition(toX(11.2), 0, toZ(out + 2.6)),
      "#e63946",
    ]);
    for (const side of [1, -1]) {
      const sign = new Mesh(new PlaneGeometry(2.05, 0.95), price);
      sign.position.set(
        toX(11.2),
        5.94,
        toZ(out + 2.6) + (room.north ? -side : side) * 0.18,
      );
      sign.rotation.y = turn + (side === 1 ? 0 : Math.PI);
      sign.name = `gas-sign-${room.id}`;
      root.add(sign);
    }
  }
  root.add(
    many("forecourt", canopies, false, 200),
    many("pump", pumps, false, 90),
    many("polesign", posts, false, 200),
  );
  // The ID kiosk: a photo booth facing the street, its name lit over the curtain.
  const kiosk = spotNamed("id-kiosk");
  if (kiosk !== undefined) {
    const [x, z] = [kiosk.x / 100 + 1.2, kiosk.z / 100 - 1.4];
    const booth = one("photobooth", "#2f6fb5");
    booth.position.set(x, 0, z);
    const label = new Mesh(
      new PlaneGeometry(1.32, 0.36),
      painted("NAKASATO ID", "#6fb4ff", 3.67),
    );
    label.position.set(x, 2.5, z + 0.575);
    label.name = "id-kiosk";
    root.add(booth, label);
  }
  return { root };
}
