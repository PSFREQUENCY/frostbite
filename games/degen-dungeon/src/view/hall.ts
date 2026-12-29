import {
  BackSide,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";

import type { Venue } from "../rules/venues.ts";
import { hallGlass } from "./glass.ts";
import { scanned } from "./ground/scan.ts";
import { one } from "./kit/kit.ts";
import { matte, softBox } from "./kit/matte.ts";
import { inkOf } from "./signs/inks.ts";
import type { Letters } from "./signs/letters.ts";
import { tint } from "./venue-kits.ts";

// The landmarks' round halls (`venues.ts` sets them out): how each is built and dressed.
export const radius = 18.5;
const domed: readonly string[] = [
  "bank",
  "cinema",
  "dome",
  "gallery",
  "museum",
];
const walls: Readonly<Record<string, string>> = {
  arcade: "#2a2350",
  store: "#cfe3f7",
  bank: "#e8dcc3",
  cinema: "#3a1d5c",
  club: "#2a2350",
  dome: "#2a2350",
  gallery: "#181c3a",
  library: "#e8dcc3",
  museum: "#f2efe6",
  records: "#1d1b33",
  studio: "#f4f8ff",
};

export const toon = (colour: string): MeshStandardMaterial =>
  matte({
    color: colour,
    side: DoubleSide,
  });

// A round hall: its wall with a gap for the doorway, a roof (a dome or a flat one with a glowing rim), an arched canopy out to the
// pavement, the floor, and the name over the door. The record label's tower rises behind its hall.
// What keeps a round wall from being a plain drum: a stone foot, slim fins all round, tall lit windows between every other pair, and a
// cornice under the roof.
function dress(
  cx: number,
  cz: number,
  height: number,
  door: number,
  gap: number,
): Group {
  const root = new Group();
  const count = 56;
  const around = Array.from({ length: count }, (_, k) => k / count).filter(
    (part) => {
      const way = part * Math.PI * 2;
      const off = Math.abs(
        ((way - door + Math.PI * 3) % (Math.PI * 2)) - Math.PI,
      );
      return off > gap / 2 + 0.03;
    },
  );
  const place = (part: number, out: number, y: number, size: Vector3) => {
    const way = part * Math.PI * 2;
    return new Matrix4().compose(
      new Vector3(cx + Math.sin(way) * out, y, cz + Math.cos(way) * out),
      new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), way),
      size,
    );
  };
  const step = 1 / count;
  const parts = [
    [
      "hall-fins",
      matte({ color: "#e9e6df", roughness: 0.4 }),
      around.map((part) =>
        place(part, radius + 0.16, height / 2, new Vector3(0.16, height, 0.42)),
      ),
    ],
    [
      "hall-foot",
      matte({ color: "#8d8a84", roughness: 0.8 }),
      around.map((part) =>
        place(
          part + step / 2,
          radius + 0.06,
          0.35,
          new Vector3(2.12, 0.7, 0.36),
        ),
      ),
    ],
    [
      "hall-cornice",
      matte({ color: "#f3f1ec", roughness: 0.45 }),
      Array.from({ length: count }, (_, k) =>
        place(
          (k + 0.5) / count,
          radius + 0.12,
          height - 0.55,
          new Vector3(2.14, 0.34, 0.6),
        ),
      ),
    ],
    [
      "hall-windows",
      hallGlass(),
      around
        .filter((_, k) => k % 2 === 0)
        .map((part) =>
          place(
            part + step / 2,
            radius + 0.03,
            height * 0.46,
            new Vector3(1.5, height * 0.5, 0.1),
          ),
        ),
    ],
    [
      // Their bronze frames: a sill, a head and the bars between the panes.
      "hall-frames",
      matte({ color: "#6d5637", metalness: 0.6, roughness: 0.35 }),
      around
        .filter((_, k) => k % 2 === 0)
        .flatMap((part) => [
          ...[-1, -0.3, 0.45, 1].map((up) =>
            place(
              part + step / 2,
              radius + 0.1,
              height * (0.46 + up * 0.25),
              new Vector3(1.6, 0.09, 0.14),
            ),
          ),
          ...[-0.75, 0, 0.75].map((off) =>
            place(
              part + step / 2 + off / (radius * Math.PI * 2),
              radius + 0.1,
              height * 0.46,
              new Vector3(0.08, height * 0.5, 0.14),
            ),
          ),
        ]),
    ],
  ] as const;
  for (const [name, material, places] of parts) {
    const mesh = new InstancedMesh(softBox(), material, places.length);
    mesh.name = name;
    mesh.castShadow = true;
    places.forEach((at, index) => mesh.setMatrixAt(index, at));
    root.add(mesh);
  }
  return root;
}

export function hall(venue: Venue, group: Group, letters: Letters): void {
  const [cx, cz] = [venue.middle.x / 100, venue.middle.z / 100];
  const height =
    venue.kind === "store"
      ? 14
      : venue.kind === "club" || venue.kind === "cinema"
        ? 10
        : 8;
  const door = venue.out === 1 ? 0 : Math.PI;
  const gap = 0.28;
  const wall = new Mesh(
    new CylinderGeometry(
      radius,
      radius,
      height,
      64,
      1,
      true,
      door + gap / 2,
      Math.PI * 2 - gap,
    ),
    toon(walls[venue.kind] ?? "#5d6470"),
  );
  wall.position.set(cx, height / 2, cz);
  const dome = domed.includes(venue.kind);
  // Its roof as it is from outside, and a plain ceiling under it, seen only from in the hall.
  const roof = one(
    dome ? "dome" : "drumroof",
    venue.kind === "bank" ? "#dba63a" : "#5b86a8",
  );
  roof.position.set(cx, height, cz);
  const ceiling = new Mesh(
    new SphereGeometry(radius - 0.25, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    matte({
      color: dome ? "#9fd8ff" : "#2a2f45",
      side: BackSide,
    }),
  );
  ceiling.position.copy(roof.position);
  ceiling.scale.y = dome ? 0.43 : 0.002;
  const rim = new Mesh(
    new TorusGeometry(radius + 0.2, 0.18, 8, 96),
    new MeshBasicMaterial({ color: tint(venue.label.length) }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(cx, height - 0.3, cz);
  const arch = new Mesh(
    new TorusGeometry(2.6, 0.35, 10, 24, Math.PI),
    toon("#f4f8ff"),
  );
  arch.position.set(cx, 0, cz + venue.out * (radius + 0.6));
  const canopy = new Mesh(
    new CylinderGeometry(2.6, 2.6, 3, 24, 1, true, -Math.PI / 2, Math.PI),
    toon("#5beac6"),
  );
  canopy.rotation.x = Math.PI / 2;
  canopy.position.set(cx, 0, cz + venue.out * (radius + 1.8));
  const floor = new Mesh(
    new CylinderGeometry(radius - 0.1, radius - 0.1, 0.08, 64),
    scanned("concrete", { across: 2.6, colour: "#59606f", deep: 0.35 }),
  );
  floor.position.set(cx, 0.04, cz);
  // The name in lit letters on a rail over the roof's edge.
  const sign = new Mesh(softBox(15, 0.14, 0.2), toon("#22252c"));
  const lift = height + (dome ? 1.4 : 0.9);
  sign.position.set(cx, lift, cz + venue.out * (radius + 0.4));
  if (venue.kind !== "bank")
    letters.add(
      venue.label,
      [cx, lift + 0.95, cz + venue.out * (radius + 0.4)],
      door,
      1.7,
      15,
      inkOf(venue.label),
    );
  group.add(wall, ceiling, roof, rim, floor, dress(cx, cz, height, door, gap));
  // The Global DEX has its own portico (`dex.ts`) where the others have a canopy and a sign; ADOR's three floors show as bands of glass.
  if (venue.kind !== "bank") group.add(arch, canopy, sign);
  if (venue.kind === "store")
    for (const level of [4.6, 9.3]) {
      const band = new Mesh(
        new TorusGeometry(radius + 0.15, 0.35, 8, 96),
        new MeshBasicMaterial({ color: "#ff8fd8" }),
      );
      band.rotation.x = Math.PI / 2;
      band.position.set(cx, level, cz);
      group.add(band);
    }
}
