import {
  BoxGeometry,
  CylinderGeometry,
  DataTexture,
  FrontSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
  RingGeometry,
} from "three";

import { atriumVoid, guideDesk } from "../rules/ador.ts";
import { painted } from "./boards.ts";
import type { Kit } from "./mall.ts";
import { tint } from "./venue-kits.ts";

// ADOR's atrium (`mall.ts` builds the rest): the gallery's floor, which is the ground floor's ceiling, open over the atrium behind a glass
// rail with gaps where the escalators arrive; the escalators themselves, their steps running; the guide desk; the banners and the lights
// under the roof. Returns each flight's steps and whether it runs up.
const metre = (centimetres: number): number => centimetres / 100;
const open = metre(atriumVoid);

// Steps that run: dark treads with a bright edge each, repeated down the flight (pixels made in code, eight to a step).
function steps(): DataTexture {
  const pixels = new Uint8Array(8 * 4);
  for (let row = 0; row < 8; row += 1) {
    const edge = row === 0;
    pixels.set(edge ? [201, 210, 227, 255] : [43, 47, 58, 255], row * 4);
  }
  const texture = new DataTexture(pixels, 1, 8);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

export function buildAtrium(
  { box, glass, put, root, solid }: Kit,
  gallery: number,
  escalators: readonly {
    readonly bottom: readonly [number, number];
    readonly top: readonly [number, number];
    readonly up: boolean;
  }[],
): (readonly [DataTexture, boolean])[] {
  // The gallery's floor, the ground floor's ceiling under it with its lights, its edge round the atrium and the glass rail on it, open
  // where the escalators arrive.
  const deck = new Mesh(
    new RingGeometry(open, 18.45, 72),
    new MeshStandardMaterial({
      color: "#ece6f2",
      roughness: 0.4,
      side: FrontSide,
    }),
  );
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = gallery;
  deck.name = "mall-gallery";
  root.add(deck);
  const ceiling = new Mesh(
    new RingGeometry(open, 18.45, 72),
    new MeshStandardMaterial({ color: "#f6f4fb", side: FrontSide }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = gallery - 0.02;
  root.add(ceiling);
  for (let k = 0; k < 24; k += 1) {
    const angle = (k / 24) * Math.PI * 2;
    const radius = k % 2 === 0 ? 7.8 : 13;
    put(
      new Mesh(
        new CylinderGeometry(0.35, 0.35, 0.04, 12),
        solid("#fff6d8", true),
      ),
      Math.sin(angle) * radius,
      gallery - 0.05,
      Math.cos(angle) * radius,
    );
  }
  put(
    new Mesh(
      new CylinderGeometry(open, open, 0.4, 72, 1, true),
      solid("#f4f8ff"),
    ),
    0,
    gallery - 0.2,
    0,
  );
  const gap = Math.asin(Math.min(1, 5.95 / open));
  const near = Math.asin(Math.min(1, 3.95 / open));
  // Rail between the escalators' tops on the north side, and all the way round the south.
  const north: readonly [number, number] = [Math.PI - near, 2 * near];
  const south: readonly [number, number] = [
    Math.PI + gap,
    2 * Math.PI - 2 * gap,
  ];
  for (const [from, length] of [north, south]) {
    put(
      new Mesh(
        new CylinderGeometry(
          open + 0.05,
          open + 0.05,
          1,
          48,
          1,
          true,
          from,
          length,
        ),
        glass,
      ),
      0,
      gallery + 0.5,
      0,
    );
    put(
      new Mesh(
        new CylinderGeometry(
          open + 0.05,
          open + 0.05,
          0.07,
          48,
          1,
          true,
          from,
          length,
        ),
        solid("#c9d2e3"),
      ),
      0,
      gallery + 1.02,
      0,
    );
  }
  // The escalators: running steps between glass sides with black handrails over a steel truss, and a comb plate at each end.
  const treads: (readonly [DataTexture, boolean])[] = [];
  for (const { bottom, top, up } of escalators) {
    const run = bottom[1] - top[1];
    const length = Math.hypot(run, gallery);
    const flight = new Group();
    flight.position.set(bottom[0], gallery / 2, (top[1] + bottom[1]) / 2);
    flight.rotation.x = Math.atan2(gallery, run);
    flight.name = up ? "mall-escalator-up" : "mall-escalator-down";
    const tread = steps();
    tread.repeat.set(1, length / 0.4);
    treads.push([tread, up]);
    const band = new Mesh(
      new BoxGeometry(0.8, 0.1, length),
      new MeshStandardMaterial({ map: tread, roughness: 0.5 }),
    );
    const truss = new Mesh(new BoxGeometry(1.5, 0.7, length), solid("#8a93a6"));
    truss.position.y = -0.4;
    flight.add(band, truss);
    for (const side of [-0.55, 0.55]) {
      const pane = new Mesh(new BoxGeometry(0.05, 0.9, length), glass);
      pane.position.set(side, 0.5, 0);
      const rail = new Mesh(
        new BoxGeometry(0.1, 0.08, length),
        solid("#11131c"),
      );
      rail.position.set(side, 0.98, 0);
      flight.add(pane, rail);
    }
    root.add(flight);
    put(
      box([1.2, 0.04, 0.8], solid("#c9d2e3")),
      bottom[0],
      0.02,
      bottom[1] + 0.4,
    );
    put(
      box([1.2, 0.04, 0.8], solid("#c9d2e3")),
      top[0],
      gallery + 0.02,
      top[1] - 0.4,
    );
  }
  // The guide desk, round and glowing, with ADOR's name over it toward the door.
  const [gx, gz] = [metre(guideDesk.x), metre(guideDesk.z)];
  put(
    new Mesh(new CylinderGeometry(0.8, 0.85, 1.05, 24), solid("#f4f1ea")),
    gx,
    0.52,
    gz,
  );
  put(
    new Mesh(
      new CylinderGeometry(0.82, 0.82, 0.08, 24),
      solid("#ff8fd8", true),
    ),
    gx,
    1.08,
    gz,
  );
  put(
    new Mesh(new CylinderGeometry(0.12, 0.12, 2.2, 12), solid("#ff8fd8", true)),
    gx,
    2.2,
    gz,
  );
  put(box([1.8, 0.6, 0.06], painted("ADOR", "#ff8fd8")), gx, 3.1, gz);
  // Banners down the atrium, and lights under the roof.
  for (let k = 0; k < 4; k += 1) {
    const angle = Math.PI / 4 + (k * Math.PI) / 2;
    put(
      box([1.6, 4.2, 0.05], painted("ADOR", tint(k))),
      Math.sin(angle) * 4,
      10.5,
      Math.cos(angle) * 4,
      angle,
    );
  }
  for (let k = 0; k < 12; k += 1) {
    const angle = (k / 12) * Math.PI * 2;
    put(
      new Mesh(new CylinderGeometry(0.6, 0.6, 0.1, 16), solid("#fff1b8", true)),
      Math.sin(angle) * 10,
      13.6,
      Math.cos(angle) * 10,
    );
  }
  return treads;
}
