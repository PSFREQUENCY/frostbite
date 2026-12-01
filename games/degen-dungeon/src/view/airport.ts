import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";

import { airport, causeway, heliport, runway } from "../rules/airport.ts";
import { jetOf } from "./jet.ts";
import { settle } from "./settle.ts";
import { canvasOf, toonSteps } from "./textures.ts";

// Nakasato Airport (`rules/airport.ts`) on its land in the sea off the east shore: the causeway from the Meme Market, the apron, the
// terminal's wavy roof on columns over the check-in desk with NAKASATO AIRPORT in neon facing the island, the control tower with its
// turning beacon, a hangar, two jets parked beside the runway, the heliport's pad where the helicopter stands (`things.ts`), a windsock,
// and the runway with its markings and edge lights. One more jet lands, rolls out and takes off again, round and round.
export interface Airport {
  readonly root: Group;
  show(seconds: number): void;
}

const m = (centimetres: number): number => centimetres / 100;
const toon = (color: string): MeshToonMaterial =>
  new MeshToonMaterial({ color, gradientMap: toonSteps });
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
    new Mesh(new BoxGeometry(ax1 - ax0, 1.6, az1 - az0), toon("#8f969e")),
    mx,
    -0.8,
    mz,
  );
  put(
    new Mesh(
      new BoxGeometry(m(runway.x0) - ax0, 0.04, az1 - az0),
      toon("#c9ccd1"),
    ),
    (ax0 + m(runway.x0)) / 2,
    0.02,
    mz,
  );
  put(
    new Mesh(
      new BoxGeometry(
        m(causeway.x1 - causeway.x0),
        1.2,
        m(causeway.z1 - causeway.z0),
      ),
      toon("#b9b2a6"),
    ),
    m(causeway.x0 + causeway.x1) / 2,
    -0.6,
    m(causeway.z0 + causeway.z1) / 2,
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
    new Mesh(new BoxGeometry(rw, 0.05, rz1 - rz0), toon("#2b2d33")),
    rx,
    0.04,
    (rz0 + rz1) / 2,
  );
  const white = toon("#f4f8ff");
  for (let z = rz0 + 10; z < rz1 - 10; z += 8)
    put(new Mesh(new BoxGeometry(0.3, 0.06, 4), white), rx, 0.07, z);
  for (const end of [rz0 + 3, rz1 - 3])
    for (let bar = -4; bar <= 4; bar += 1.6)
      put(new Mesh(new BoxGeometry(0.6, 0.06, 4), white), rx + bar, 0.07, end);
  const light = lit("#ffd166");
  const blue = lit("#6aa8ff");
  for (let lamp = 0; rz0 + lamp * 10 <= rz1; lamp += 1)
    for (const x of [rx0 + 0.2, rx1 - 0.2])
      put(
        new Mesh(new SphereGeometry(0.15, 6, 4), lamp % 2 === 0 ? light : blue),
        x,
        0.2,
        rz0 + lamp * 10,
      );
  // The terminal: a wavy roof on columns over the desk, a glass wall to the sea with a gap for the causeway, and the sign.
  const [tz0, tz1, tx] = [160, 186, 375.5];
  const canopy = toon("#e8e2d6");
  canopy.side = DoubleSide;
  const roof = put(
    new Mesh(
      new CylinderGeometry(9, 9, tz1 - tz0, 24, 1, true, Math.PI - 0.55, 1.1),
      canopy,
    ),
    tx,
    -2.2,
    (tz0 + tz1) / 2,
  );
  roof.rotation.x = Math.PI / 2;
  for (const x of [tx - 4.2, tx + 4.2])
    for (let z = tz0 + 1; z <= tz1 - 1; z += 6)
      put(
        new Mesh(new CylinderGeometry(0.18, 0.18, 5.6, 8), toon("#c9ced6")),
        x,
        2.8,
        z,
      );
  const glass = new MeshBasicMaterial({
    color: "#9fe8ff",
    depthWrite: false,
    opacity: 0.25,
    side: DoubleSide,
    transparent: true,
  });
  put(
    new Mesh(new BoxGeometry(0.1, 5.5, 14.5), glass),
    ax0 + 0.3,
    2.75,
    tz0 + 7.25,
  );
  put(
    new Mesh(new BoxGeometry(1.6, 1.1, 3), toon("#2a2350")),
    m(37_800) + 0.9,
    0.55,
    m(17_000),
  );
  const art = canvasOf(512, 80, (pen) => {
    pen.fillStyle = "#0b0a1a";
    pen.fillRect(0, 0, 512, 80);
    pen.font = "bold 46px sans-serif";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.shadowColor = "#38e8ff";
    pen.shadowBlur = 16;
    pen.fillStyle = "#38e8ff";
    pen.fillText("NAKASATO AIRPORT", 256, 42);
  });
  const sign = put(
    new Mesh(
      new PlaneGeometry(14, 2.2),
      art === null
        ? lit("#38e8ff")
        : new MeshBasicMaterial({ map: art, toneMapped: false }),
    ),
    ax0 - 0.2,
    8.6,
    (tz0 + tz1) / 2,
  );
  sign.rotation.y = -Math.PI / 2;
  // The control tower, the hangar, the heliport's pad and the windsock.
  put(
    new Mesh(new CylinderGeometry(1.1, 1.5, 22, 12), toon("#d9dde3")),
    373,
    11,
    150,
  );
  put(
    new Mesh(
      new CylinderGeometry(2.6, 2.2, 3, 16),
      new MeshBasicMaterial({
        color: "#7fe0ff",
        opacity: 0.55,
        transparent: true,
      }),
    ),
    373,
    23.5,
    150,
  );
  put(
    new Mesh(new CylinderGeometry(2.8, 2.8, 0.4, 16), toon("#2a2f45")),
    373,
    25.2,
    150,
  );
  const shed = toon("#a7b0ba");
  shed.side = DoubleSide;
  const hangar = put(
    new Mesh(new CylinderGeometry(6, 6, 14, 20, 1, true, 0, Math.PI), shed),
    377,
    0,
    295,
  );
  hangar.rotation.z = Math.PI / 2;
  const [hx, hz] = [m(heliport.x), m(heliport.z)];
  put(
    new Mesh(new CylinderGeometry(3.6, 3.6, 0.08, 32), toon("#3a3f47")),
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
    put(
      new Mesh(new BoxGeometry(w, 0.06, d), lit("#f4f8ff")),
      hx + x,
      0.12,
      hz,
    );
  put(new Mesh(new CylinderGeometry(0.06, 0.06, 5, 6), white), 384, 2.5, 160);
  const sock = new Mesh(
    new ConeGeometry(0.45, 2.2, 10, 1, true),
    toon("#ff8a5b"),
  );
  sock.name = "windsock";
  sock.position.set(384, 4.7, 161.1);
  sock.rotation.x = -Math.PI / 2;
  root.add(sock);
  // Two jets parked nose to the runway, and the one that flies.
  for (const [z, livery] of [
    [240, "#ff3df2"],
    [266, "#38e8ff"],
  ] as const) {
    const parked = jetOf(livery);
    parked.position.set(378.5, 0, z);
    still.add(parked);
  }
  const flyer = jetOf("#ffd166");
  flyer.name = "airport-jet";
  root.add(flyer);
  const beacon = new Mesh(new BoxGeometry(0.2, 0.3, 1.6), lit("#ff2d3d"));
  beacon.name = "tower-beacon";
  beacon.position.set(373, 25.7, 150);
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
