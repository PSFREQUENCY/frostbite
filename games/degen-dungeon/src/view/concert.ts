import {
  ConeGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";

import { concertSites, showTick, stage } from "../rules/concert.ts";
import type { DayState } from "../rules/types.ts";
import { buildLooked, type Actor } from "./actor.ts";
import { doingOf, gather, type Gathered } from "./crowd-people.ts";
import { painted } from "./signs/neon-board.ts";
import { metres } from "./city.ts";
import { inShot } from "./lens.ts";
import { bandLooks, luxLook } from "./looks.ts";
import { dancing, dancingAt } from "./hostess.ts";
import { buildZuri } from "./zuri.ts";
import { many, one, type Placed } from "./kit/kit.ts";
import { matte, softBox } from "./kit/matte.ts";

// The Floe Amphitheater (`rules/concert.ts`) on the Old Floe's north-east lawn: a stage facing south with a glowing screen, a lighting
// truss and speaker stacks, a bowl of benches in rings, and on the middle street a stadium gate with turnstiles, guards and a row of walk-
// through metal detectors under its sign. On day two, from late in the day, Lux and her band are on stage and the bowl fills; while her
// show plays (the thirty-second clip) the lights sweep and everyone dances. Posters for the show on ADOR's wall, where the flyer crew
// works, and Miss Mirinda on The Long Game's floor. It reads the day and decides nothing.
export interface Concert {
  readonly root: Group;
  show(day: DayState | null, seconds: number): void;
}
// How long the show runs once the drink is handed over (the clip's length; the day waits while it plays, so the view keeps the time).
const showSeconds = 30;

const [sx, sz] = [metres(stage.x), metres(stage.z)];
// The front edge of the stage, which the bowl's rings face.
const front = sz + 4.5;
const toon = (color: string): MeshStandardMaterial => matte({ color });

// How many fans are drawn at most, and what they wear.
const fanCount = 96;
const shirts = [
  "#ff5d5d",
  "#5beac6",
  "#ffd166",
  "#6aa8ff",
  "#ff6fb5",
  "#c9b6ff",
] as const;

// The show's own picture: rings and bars of light that beat with the song.
const stageLight = (): ShaderMaterial =>
  new ShaderMaterial({
    fragmentShader: `
varying vec2 vUv; uniform float uTime; uniform float uLive;
void main() {
  vec2 p = (vUv - 0.5) * vec2(2.6, 1.0);
  float beat = 0.5 + 0.5 * sin(uTime * 8.4);
  float r = length(p);
  float rings = smoothstep(0.42, 0.5, abs(fract(r * 3.4 - uTime * 0.55) - 0.5) + 0.06 * beat);
  float bar = step(vUv.y, 0.16 + 0.5 * abs(sin(floor(vUv.x * 34.0) * 1.7 + uTime * 5.0)) * (0.4 + 0.6 * beat) * smoothstep(0.05, 0.4, abs(vUv.x - 0.5)));
  vec3 a = 0.5 + 0.5 * cos(uTime * 0.5 + r * 3.0 + vec3(0.0, 2.1, 4.2));
  vec3 b = mix(vec3(1.0, 0.25, 0.6), vec3(0.2, 0.95, 0.85), vUv.x);
  vec3 light = a * rings * 0.75 + b * bar * step(0.35, fract(vUv.x * 34.0)) * 0.9 + a * exp(-r * 7.0) * (0.6 + beat);
  vec2 dot_ = fract(vUv * vec2(260.0, 100.0)) - 0.5;
  light *= 0.72 + 0.5 * smoothstep(0.5, 0.15, length(dot_));
  gl_FragColor = vec4(light * uLive * 1.25 + 0.012, 1.0);
}`,
    uniforms: { uLive: { value: 0.4 }, uTime: { value: 0 } },
    vertexShader:
      "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  });

export function buildConcert(): Concert {
  const root = new Group();
  root.name = "concert";
  // The stage under its truss, modelled (`kit/`), and the wall of light behind the band.
  const rig = one("bigstage");
  rig.position.set(sx, 0, sz);
  const screen = new Mesh(new PlaneGeometry(17.8, 6.8), stageLight());
  screen.name = "concert-screen";
  screen.position.set(sx, 4.9, sz - 4.13);
  root.add(rig, screen);
  // The beams of light from the truss, swept while the show is on.
  const beams = [-6, -2, 2, 6].map((offset) => {
    const beam = new Mesh(
      new ConeGeometry(1.6, 9, 16, 1, true),
      new MeshBasicMaterial({
        color: offset < 0 ? "#ff6fb5" : "#5beac6",
        depthWrite: false,
        opacity: 0.22,
        side: DoubleSide,
        transparent: true,
      }),
    );
    beam.geometry.translate(0, -4.5, 0);
    beam.position.set(sx + offset, 9.8, sz - 3.2);
    root.add(beam);
    return beam;
  });
  // The bowl: rings of benches facing the stage, each a step higher toward the street.
  const benches: [number, number, number, number][] = [];
  for (let ring = 0; ring < 6; ring += 1) {
    const radius = 7 + ring * 2.6;
    for (let a = -1.15; a <= 1.15; a += 1.6 / radius)
      benches.push([
        sx + Math.sin(a) * radius,
        0.2 + ring * 0.12,
        front + Math.cos(a) * radius,
        -a,
      ]);
  }
  root.add(
    many(
      "pew",
      benches.map(([x, y, z, turn]): Placed => [
        new Matrix4().makeRotationY(turn + Math.PI).setPosition(x, y - 0.2, z),
        "#ffffff",
      ]),
      false,
      110,
    ),
  );
  // The crowd on the benches, front rows first: real people made coarse for a crowd (`crowd-people.ts`), made the first time the show
  // is on.
  const fans = new Group();
  fans.name = "concert-crowd";
  root.add(fans);
  let crowd: Gathered | null = null;
  // The band and Lux, with her two buns.
  const band: Actor[] = bandLooks.map((look, index) =>
    buildLooked(look, `band-${String(index)}`),
  );
  [
    [sx - 4, sz + 1],
    [sx + 4, sz + 1],
    [sx, sz - 2],
    [sx + 5, sz - 2],
  ].forEach(([x = 0, z = 0], index) => {
    band[index]?.root.position.set(x, 1.2, z);
  });
  const kitDrums = one("drums");
  kitDrums.position.set(sx, 1.2, sz - 1.3);
  const keyboard = one("keys");
  keyboard.position.set(sx + 5, 1.2, sz - 1.4);
  root.add(kitDrums, keyboard);
  const lux = buildLooked(luxLook, "lux");
  for (const side of [-1, 1]) {
    const bun = new Mesh(new SphereGeometry(0.11, 20, 14), toon("#111111"));
    bun.position.set(side * 0.13, luxLook.height * 0.98, -0.02);
    lux.root.add(bun);
  }
  lux.root.position.set(sx, 1.2, front - 1.4);
  const performers = new Group();
  performers.add(lux.root, ...band.map(({ root: player }) => player));
  root.add(performers);
  // The stadium gate on the middle street: its sign, turnstiles and four walk-through metal detectors.
  const gate = concertSites.find(({ id }) => id === "concert-gate");
  const [gx, gz] = [metres(gate?.x ?? 0), metres(gate?.z ?? 0) - 3.4];
  const sign = new Mesh(
    softBox(7, 1.2, 0.2),
    painted("FLOE AMPHITHEATER", "#ff6fb5", 5.8),
  );
  sign.position.set(gx, 4.2, gz);
  root.add(sign);
  const posts = one("gateposts");
  posts.position.set(gx, 0, gz);
  root.add(
    posts,
    many(
      "detector",
      [0, 1, 2, 3].map((lane): Placed => [
        new Matrix4().makeTranslation(gx - 2.4 + lane * 1.6, 0, gz + 0.6),
        "#ffffff",
      ]),
    ),
  );
  // Fresh posters for the show in lit frames along the wall behind the flyer crew.
  const flyers = concertSites.find(({ id }) => id === "flyers");
  const poster = painted("LUX LIVE TONIGHT", "#ffd166", 0.68);
  for (let k = 0; k < 3; k += 1) {
    const x = metres(flyers?.x ?? 0) - 11.4 + k * 2.2;
    const z = metres(flyers?.z ?? 0) + 2.3;
    const stand = one("posterframe");
    stand.position.set(x, 0, z);
    root.add(stand);
    // Toward the street.
    const sheet = new Mesh(new PlaneGeometry(1.16, 1.7), poster);
    sheet.position.set(x, 1.36, z - 0.09);
    sheet.rotation.y = Math.PI;
    root.add(sheet);
  }
  // Miss Mirinda on The Long Game's floor.
  const mirinda = buildZuri({ tickets: false });
  mirinda.root.position.set(dancingAt.x, 0, dancingAt.z);
  root.add(mirinda.root);
  const guest = new Vector3();
  let last = 0;
  let began: number | null = null;
  return {
    root,
    show(day, seconds) {
      const dt = Math.min(0.1, Math.max(0, seconds - last));
      last = seconds;
      root.visible = day !== null;
      if (day === null) return;
      const given = day.done.includes("concert-show");
      if (!given) began = null;
      else began ??= seconds;
      const live = began !== null && seconds - began < showSeconds;
      const on =
        live || (day.day === 2 && day.loop === 0 && day.tick >= showTick);
      performers.visible = on;
      fans.visible = on;
      for (const beam of beams) beam.visible = on;
      if (on) {
        // Everyone dances to the beat, a row a breath behind the row in front; Lux turns and throws her arms up, the beams sweep.
        const beat = Math.abs(Math.sin(seconds * 4.2));
        if (crowd === null) {
          crowd = gather(fanCount);
          fans.add(crowd.company.group);
        }
        const dancing = crowd;
        benches.slice(0, fanCount).forEach(([x, y, z], index) => {
          if (inShot(x, z)) return;
          dancing.add(
            index,
            x,
            y + 0.2,
            z,
            Math.atan2(sx - x, front - z),
            1,
            shirts[index % shirts.length] ?? "#ffffff",
            doingOf(
              "party",
              seconds,
              Math.floor(index / 12) * 0.12,
              index % 2 === 1,
              false,
            ),
          );
        });
        dancing.settle();
        lux.move(live ? 9 : 0, seconds, dt, false, live);
        lux.root.rotation.y = live ? Math.sin(seconds * 1.7) * 0.9 : 0;
        lux.root.position.y = 1.2 + (live ? beat * 0.12 : 0);
        band.forEach((player, index) => {
          player.move(0, seconds + index, dt, false, live && index !== 2);
        });
        beams.forEach((beam, index) => {
          beam.rotation.z =
            Math.sin(seconds * (live ? 1.6 : 0.5) + index) * 0.5;
          beam.rotation.x = 0.35 + Math.cos(seconds * 1.1 + index) * 0.2;
        });
        const { uniforms } = screen.material;
        if (uniforms.uTime !== undefined) uniforms.uTime.value = seconds;
        if (uniforms.uLive !== undefined) uniforms.uLive.value = live ? 1 : 0.4;
      }
      // She dances at the studio on any day, seen only near, and stops for whoever talks to her.
      const [hx, hz] = [metres(day.x), metres(day.z)];
      const { root: she } = mirinda;
      she.visible = Math.hypot(hx - dancingAt.x, hz - dancingAt.z) < 60;
      if (!she.visible) return;
      const talking = dancing(day.talk);
      if (talking)
        she.rotation.y = Math.atan2(hx - dancingAt.x, hz - dancingAt.z);
      mirinda.pose(0, seconds, {
        guest: talking ? guest.set(hx, 1.5, hz) : null,
        moving: talking ? null : "danceEasy",
        talking,
      });
    },
  };
}
