import {
  AmbientLight,
  BufferGeometry,
  Color,
  DirectionalLight,
  Fog,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  Float32BufferAttribute,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  SphereGeometry,
  Vector3,
  type Scene,
} from "three";

import { eraOf, stormEra } from "../rules/calendar.ts";
import { box, hash } from "./hash.ts";
import { buildSkyDome } from "./sky-dome.ts";

// The light of each era of the story: a clear cold morning for the riot, a pink haze for the mania, grey snow for the winter, a clean bright
// Launch Day, and Moon Night under a huge moon; SHA Beach gets the first sunrise of the game. Snow falls round the camera in the winter.
interface Mood {
  readonly fog: number;
  readonly ground: string;
  readonly key: string;
  readonly power: number;
  readonly sky: string;
}
const moods: readonly Mood[] = [
  { fog: 900, ground: "#8a8578", key: "#ffe0c2", power: 1.9, sky: "#a9c4e2" },
  { fog: 800, ground: "#8a7484", key: "#ffc9a8", power: 1.8, sky: "#d9a3b4" },
  { fog: 260, ground: "#c9d7e3", key: "#e8f6ff", power: 1.1, sky: "#9aaec4" },
  { fog: 1_000, ground: "#8a8a80", key: "#fff6e6", power: 2.1, sky: "#9fd0f5" },
  { fog: 700, ground: "#262d45", key: "#c9d7ff", power: 1.2, sky: "#070a1a" },
];
const sunrise: Mood = {
  fog: 500,
  ground: "#ffb36b",
  key: "#ffd2a1",
  power: 2.2,
  sky: "#ff9a6b",
};

export interface Light {
  // The story day's mood, the clock (seconds), where the hero is (metres), and the time of day: `sun` from 0 (morning) to 1 (dusk), and
  // `dark` from 0 (day) to 1 (night). The sun crosses the sky from east to west and the moon rises after it; the stars come out.
  set(
    scene: Scene,
    day: number,
    beach: boolean,
    seconds: number,
    x: number,
    z: number,
    sun?: number,
    dark?: number,
    space?: boolean,
  ): void;
  readonly root: Group;
}
// How far round the hero shadows are cast (metres), and how fine they are.
const shadowReach = 30;
const shadowSize = 2_048;
const nightSky = new Color("#0b1030");
const moonlight = new Color("#9fb8ff");

export function buildLight(): Light {
  const root = new Group();
  root.name = "light";
  const hemisphere = new HemisphereLight("#ffffff", "#334", 1.8);
  const ambient = new AmbientLight("#ffffff", 0.6);
  const sun = new DirectionalLight("#ffffff", 2.4);
  sun.position.set(120, 220, 260);
  sun.target.position.set(180, 0, 180);
  // Its shadows fall over the street round the hero, and nowhere else.
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, {
    bottom: -shadowReach,
    far: 260,
    left: -shadowReach,
    near: 1,
    right: shadowReach,
    top: shadowReach,
  });
  const flakes = new InstancedMesh(
    new PlaneGeometry(0.15, 0.15),
    new MeshBasicMaterial({ color: "#ffffff" }),
    900,
  );
  flakes.name = "snow";
  const disc = (colour: string, size: number): Mesh => {
    const made = new Mesh(
      new SphereGeometry(size, 20, 14),
      new MeshBasicMaterial({ color: colour, fog: false }),
    );
    made.name = colour === "#fff3c4" ? "sun-disc" : "moon-disc";
    return made;
  };
  const sunDisc = disc("#fff3c4", 16);
  const moonDisc = disc("#e8eeff", 10);
  const starAt: number[] = [];
  for (let index = 0; index < 700; index += 1) {
    const angle = hash(index, 3, 1) * Math.PI * 2;
    const rise = 0.15 + hash(index, 4, 1) * 0.85;
    starAt.push(
      Math.cos(angle) * Math.cos(rise) * 480,
      Math.sin(rise) * 480,
      Math.sin(angle) * Math.cos(rise) * 480,
    );
  }
  const starField = new BufferGeometry();
  starField.setAttribute("position", new Float32BufferAttribute(starAt, 3));
  const stars = new Points(
    starField,
    new PointsMaterial({
      color: "#ffffff",
      fog: false,
      opacity: 0,
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
    }),
  );
  stars.name = "stars";
  const dome = buildSkyDome();
  root.add(
    dome.root,
    hemisphere,
    ambient,
    sun,
    sun.target,
    flakes,
    sunDisc,
    moonDisc,
    stars,
  );
  let shown = "";
  let mood: Mood = sunrise;
  const sky = new Color();
  const sunWay = new Vector3();
  return {
    root,
    set(
      scene,
      day,
      beach,
      seconds,
      x,
      z,
      along = 0.3,
      dark = 0,
      space = false,
    ) {
      const key = `${String(day)}${String(beach)}`;
      if (key !== shown) {
        shown = key;
        mood = beach ? sunrise : (moods[eraOf(day) - 1] ?? moods[0] ?? sunrise);
        scene.fog = new Fog(mood.sky, mood.fog / 9, mood.fog);
        hemisphere.groundColor.set(mood.ground);
        const ground = scene.getObjectByName("ground");
        if (
          ground instanceof Mesh &&
          ground.material instanceof MeshStandardMaterial
        )
          ground.material.color
            .set("#ffffff")
            .lerp(new Color(mood.ground), 0.25);
      }
      const night = beach ? 0 : space ? 1 : dark;
      sky.set(mood.sky).lerp(nightSky, night);
      if (space) sky.set("#000000");
      scene.background = sky;
      if (scene.fog instanceof Fog) {
        scene.fog.color.copy(sky);
        scene.fog.near = space ? 600 : mood.fog / 9;
        scene.fog.far = space ? 4_000 : mood.fog;
      }
      hemisphere.color.copy(sky);
      hemisphere.intensity = 1.35 - night * 0.55;
      ambient.intensity = 0.4 - night * 0.05;
      // The sun from east to west through the day; the moon after dark.
      const arc = night > 0.5 ? 0.2 + night * 0.4 : 0.22 + along * 0.6;
      const [dx, dy, dz] = [
        Math.cos(arc * Math.PI),
        Math.sin(arc * Math.PI),
        0.35,
      ];
      // Kept to whole steps of its shadows' own grain, so their edges do not swim as the hero walks.
      const grain = (shadowReach * 2 * 8) / shadowSize;
      const [tx, tz] = [
        Math.round(x / grain) * grain,
        Math.round(z / grain) * grain,
      ];
      sun.target.position.set(tx, 0, tz);
      sun.position.set(tx + dx * 130, Math.max(0.35, dy) * 130, tz + dz * 130);
      sun.color.set(mood.key).lerp(moonlight, night);
      dome.set(sky, sun.color, sunWay.set(dx, dy, dz), x, z, night);
      sun.intensity = mood.power * 1.7 * (1 - night * 0.8) * (0.6 + dy * 0.4);
      sunDisc.visible = night < 0.5;
      moonDisc.visible = night >= 0.5;
      (night < 0.5 ? sunDisc : moonDisc).position.set(
        x + dx * 450,
        dy * 380 + 20,
        z + dz * 450,
      );
      stars.position.set(x, 0, z);
      stars.visible = night > 0.05;
      stars.material.opacity = night;
      flakes.visible = eraOf(day) === stormEra && !beach;
      if (!flakes.visible) return;
      for (let index = 0; index < 900; index += 1) {
        const fall = 30 - ((seconds * 2 + hash(index, 8, 1) * 30) % 30);
        flakes.setMatrixAt(
          index,
          box(
            x + (hash(index, 1, 8) - 0.5) * 60,
            fall,
            z + (hash(index, 2, 9) - 0.5) * 60,
            1,
            1,
            1,
          ),
        );
      }
      flakes.instanceMatrix.needsUpdate = true;
    },
  };
}
