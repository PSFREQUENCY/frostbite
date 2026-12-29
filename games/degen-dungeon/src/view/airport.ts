import {
  BoxGeometry,
  type Material,
  CylinderGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";

import { airport, causeway, heliport, runway } from "../rules/airport.ts";
import { many, one, sharedKit } from "./kit/kit.ts";
import { scanned } from "./ground/scan.ts";
import { jetOf } from "./jet.ts";
import { settle } from "./settle.ts";
import { painted } from "./signs/neon-board.ts";
import { matte, softBox } from "./kit/matte.ts";

// Nakasato Airport (`rules/airport.ts`) on its land in the sea off the east shore: the causeway from the Meme Market, the apron, the
// terminal's wavy roof on columns over the check-in desk with NAKASATO AIRPORT in neon facing the island, the control tower with its
// turning beacon, a hangar, two jets parked beside the runway, the heliport's pad where the helicopter stands (`things.ts`), a windsock,
// and the runway with its markings and edge lights. One more jet lands, rolls out and takes off again, round and round.
export interface Airport {
  readonly root: Group;
  show(seconds: number): void;
}

const m = (centimetres: number): number => centimetres / 100;
const toon = (color: string): MeshStandardMaterial => matte({ color });
const lit = (color: string): MeshBasicMaterial =>
  new MeshBasicMaterial({ color, toneMapped: false });
// Where the flying jet is in its 36-second round (metres along the runway, and up): in from the south over the sea, down onto the
// runway, rolling out, a wait, then off to the north and climbing away.
export function flightAt(
  t: number,
  start: number,
  end: number,
): readonly [number, number] {
  const part = (from: number, length: number): number =>
    Math.max(0, Math.min(1, (t - from) / length));
  const [touch, stop, lift] = [end - 30, start + 70, start + 20];
  if (t < 10)
    return [touch + 170 * (1 - part(0, 10)), 30 * (1 - part(0, 10)) ** 1.6];
  if (t < 15)
    return [touch - (touch - stop) * Math.sin((part(10, 5) * Math.PI) / 2), 0];
  if (t < 20) return [stop, 0];
  if (t < 30) {
    const z = stop - (stop + 80) * part(20, 10) ** 2;
    return [z, Math.max(0, (lift - z) * 0.35)];
  }
  return [-200, 80];
}

// A sheet of glass in a white frame, standing along z.
function paneAt(
  glass: Material,
  x: number,
  y: number,
  z: number,
  long: number,
): Group {
  const root = new Group();
  root.position.set(x, y, z);
  root.add(new Mesh(new BoxGeometry(0.03, y * 2, long), glass));
  const bars = Math.max(1, Math.round(long / 1.8));
  for (let k = 0; k <= bars; k += 1) {
    const bar = new Mesh(softBox(0.09, y * 2, 0.07), toon("#eceff1"));
    bar.position.z = -long / 2 + (long * k) / bars;
    root.add(bar);
  }
  for (const up of [-y, 0, y]) {
    const rail = new Mesh(softBox(0.09, 0.08, long), toon("#eceff1"));
    rail.position.y = up;
    root.add(rail);
  }
  return root;
}

export function buildAirport(): Airport {
  const root = new Group();
  root.name = "airport";
  const still = new Group();
  root.add(still);
  const put = (mesh: Mesh, x: number, y: number, z: number): Mesh => {
    mesh.position.set(x, y, z);
    still.add(mesh);
    return mesh;
  };
  const [ax0, ax1, az0, az1] = [
    m(airport.x0),
    m(airport.x1),
    m(airport.z0),
    m(airport.z1),
  ];
  const [mx, mz] = [(ax0 + ax1) / 2, (az0 + az1) / 2];
  // The land, its paving, and the causeway.
  put(
    new Mesh(
      softBox(ax1 - ax0, 1.6, az1 - az0),
      scanned("concrete", { across: 4, colour: "#a9adb2" }),
    ),
    mx,
    -0.8,
    mz,
  );
  put(
    new Mesh(
      softBox(m(runway.x0) - ax0, 0.04, az1 - az0),
      scanned("concrete", { across: 6, colour: "#c4c7cb" }),
    ),
    (ax0 + m(runway.x0)) / 2,
    0.02,
    mz,
  );
  root.add(
    many("causeway", [
      [
        new Matrix4().makeTranslation(365, 0, m(causeway.z0 + causeway.z1) / 2),
        "#ffffff",
      ],
    ]),
  );
  // The runway: asphalt, a dashed middle line, threshold bars, and lights down both edges.
  const [rx0, rx1, rz0, rz1] = [
    m(runway.x0),
    m(runway.x1),
    m(runway.z0),
    m(runway.z1),
  ];
  const [rx, rw] = [(rx0 + rx1) / 2, rx1 - rx0];
  put(
    new Mesh(
      softBox(rw, 0.05, rz1 - rz0),
      scanned("asphalt", { across: 5, colour: "#5a5c62" }),
    ),
    rx,
    0.04,
    (rz0 + rz1) / 2,
  );
  const white = toon("#f4f8ff");
  for (let z = rz0 + 10; z < rz1 - 10; z += 8)
    put(new Mesh(softBox(0.3, 0.06, 4), white), rx, 0.07, z);
  for (const end of [rz0 + 3, rz1 - 3])
    for (let bar = -4; bar <= 4; bar += 1.6)
      put(new Mesh(softBox(0.6, 0.06, 4), white), rx + bar, 0.07, end);
  const light = lit("#ffd166");
  const blue = lit("#6aa8ff");
  for (let lamp = 0; rz0 + lamp * 10 <= rz1; lamp += 1)
    for (const x of [rx0 + 0.2, rx1 - 0.2])
      put(
        new Mesh(
          new SphereGeometry(0.15, 20, 14),
          lamp % 2 === 0 ? light : blue,
        ),
        x,
        0.2,
        rz0 + lamp * 10,
      );
  // The terminal: a wave of white shell on forked columns over the check-in desks, glass toward the island with a gap for the causeway, and
  // the sign.
  const [tz0, tz1, tx] = [160, 186, 375.5];
  const stand = (
    name: Parameters<typeof one>[0],
    x: number,
    z: number,
    clear = false,
  ): void => {
    const thing = one(name, "#ffffff", clear);
    thing.position.set(x, 0, z);
    root.add(thing);
  };
  stand("terminal", tx, (tz0 + tz1) / 2);
  stand("checkin", m(37_800) + 0.9, m(17_000));
  const glass = sharedKit().glass;
  for (const [z, long] of [
    [167.2, 14.5],
    [185.6, 1],
  ] as const)
    root.add(paneAt(glass, ax0 + 0.3, 2.4, z, long));
  const sign = put(
    new Mesh(
      new PlaneGeometry(14, 2.2),
      painted("NAKASATO AIRPORT", "#38e8ff", 6.36),
    ),
    ax0 - 0.2,
    8.6,
    (tz0 + tz1) / 2,
  );
  sign.rotation.y = -Math.PI / 2;
  // The control tower, the hangar, the heliport's pad and the windsock.
  stand("controltower", 373, 150, true);
  stand("hangar", 377, 295);
  const [hx, hz] = [m(heliport.x), m(heliport.z)];
  put(
    new Mesh(
      new CylinderGeometry(3.6, 3.6, 0.08, 32),
      scanned("asphalt", { across: 3, colour: "#6a6d74" }),
    ),
    hx,
    0.05,
    hz,
  );
  put(
    new Mesh(new TorusGeometry(3.2, 0.08, 6, 40), lit("#ffd166")),
    hx,
    0.1,
    hz,
  ).rotation.x = Math.PI / 2;
  for (const [w, d, x] of [
    [0.4, 3, -1],
    [0.4, 3, 1],
    [2, 0.4, 0],
  ] as const)
    put(new Mesh(softBox(w, 0.06, d), lit("#f4f8ff")), hx + x, 0.12, hz);
  put(new Mesh(new CylinderGeometry(0.06, 0.06, 5, 16), white), 384, 2.5, 160);
  const sock = one("windsock");
  sock.name = "windsock";
  sock.position.set(384, 4.7, 160);
  root.add(sock);
  // Two jets parked nose to the runway, and the one that flies.
  for (const [z, livery] of [
    [240, "#ff3df2"],
    [266, "#38e8ff"],
  ] as const) {
    const parked = jetOf(livery);
    parked.position.set(378.5, 0, z);
    root.add(parked);
  }
  const flyer = jetOf("#ffd166");
  flyer.name = "airport-jet";
  root.add(flyer);
  const beacon = new Mesh(softBox(0.2, 0.3, 1.6), lit("#ff2d3d"));
  beacon.name = "tower-beacon";
  beacon.position.set(373, 25.5, 151.6);
  root.add(beacon);
  settle(still);
  return {
    root,
    show(seconds) {
      const t = seconds % 36;
      const [z, y] = flightAt(t, rz0, rz1);
      flyer.visible = t < 30;
      flyer.position.set(rx, y, z);
      flyer.rotation.x = y > 0.5 ? (t < 10 ? -0.06 : 0.14) : 0;
      beacon.rotation.y = seconds * 3;
      sock.rotation.z = Math.sin(seconds * 1.3) * 0.15;
    },
  };
}
