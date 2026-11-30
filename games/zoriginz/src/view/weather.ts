import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  NormalBlending,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";

import type { Weather } from "../screen/scene.ts";

// Weather round the camera: a box of motes the GPU moves (rain streaking down, snow drifting, ash and embers rising or falling,
// spores floating), wrapped so the box always surrounds the eye. Clear skies and mist show none.
const box = new Vector3(36, 22, 36);
const count = 2400;

const vertexShader = `
uniform float time;
uniform float fall;
uniform float sway;
uniform float size;
uniform vec3 eye;
uniform vec3 span;
attribute float seed;
varying float vFade;
void main() {
  vec3 p = position;
  p.y = mod(p.y - time * fall * (0.7 + seed * 0.6), span.y);
  p.x += sin(time * 0.7 + seed * 40.0) * sway;
  p.z += cos(time * 0.6 + seed * 31.0) * sway;
  vec3 world = eye + mod(p - eye + span * 0.5, span) - span * 0.5;
  world.y = eye.y - span.y * 0.4 + p.y;
  vec4 view = modelViewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * view;
  gl_PointSize = size * (0.6 + seed) * 60.0 / max(1.0, -view.z);
  vFade = smoothstep(0.0, 4.0, -view.z) * (1.0 - smoothstep(14.0, 18.0, length(world.xz - eye.xz)));
}`;

const fragmentShader = `
uniform vec3 colour;
uniform float streak;
varying float vFade;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = streak > 0.5 ? abs(c.x) * 6.0 + abs(c.y) * 0.9 : length(c) * 2.0;
  float a = (1.0 - smoothstep(0.6, 1.0, d)) * vFade;
  if (a < 0.02) discard;
  gl_FragColor = vec4(colour, a * 0.8);
}`;

const kinds: Readonly<
  Record<
    Weather,
    {
      readonly colour: string;
      readonly fall: number;
      readonly glow: boolean;
      readonly size: number;
      readonly streak: boolean;
      readonly sway: number;
    } | null
  >
> = {
  ash: {
    colour: "#6d6762",
    fall: 0.6,
    glow: false,
    size: 0.9,
    streak: false,
    sway: 0.6,
  },
  clear: null,
  embers: {
    colour: "#ff8a3a",
    fall: -0.9,
    glow: true,
    size: 0.7,
    streak: false,
    sway: 0.4,
  },
  mist: null,
  rain: {
    colour: "#b9c8d8",
    fall: 14,
    glow: false,
    size: 1.6,
    streak: true,
    sway: 0,
  },
  snow: {
    colour: "#f4f6fa",
    fall: 1.1,
    glow: false,
    size: 1.1,
    streak: false,
    sway: 0.8,
  },
  spores: {
    colour: "#d8f0a0",
    fall: -0.25,
    glow: true,
    size: 0.6,
    streak: false,
    sway: 1,
  },
  storm: {
    colour: "#a8b4c4",
    fall: 22,
    glow: false,
    size: 1.8,
    streak: true,
    sway: 0.2,
  },
};

export interface WeatherView {
  readonly points: Points;
  update(weather: Weather, time: number, eye: Vector3): void;
}

export function createWeather(): WeatherView {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  let state = 12345;
  const next = (): number => {
    state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
    return state / 4_294_967_296;
  };
  for (let index = 0; index < count; index += 1) {
    positions.set([next() * box.x, next() * box.y, next() * box.z], index * 3);
    seeds[index] = next();
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("seed", new BufferAttribute(seeds, 1));
  const uniforms = {
    colour: { value: new Color() },
    eye: { value: new Vector3() },
    fall: { value: 1 },
    size: { value: 1 },
    span: { value: box },
    streak: { value: 0 },
    sway: { value: 0 },
    time: { value: 0 },
  };
  const material = new ShaderMaterial({
    depthWrite: false,
    fragmentShader,
    transparent: true,
    uniforms,
    vertexShader,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    update(weather, time, eye) {
      const kind = kinds[weather];
      points.visible = kind !== null;
      if (kind === null) return;
      uniforms.colour.value.set(kind.colour);
      uniforms.fall.value = kind.fall;
      uniforms.size.value = kind.size;
      uniforms.streak.value = kind.streak ? 1 : 0;
      uniforms.sway.value = kind.sway;
      uniforms.time.value = time;
      uniforms.eye.value.copy(eye);
      material.blending = kind.glow ? AdditiveBlending : NormalBlending;
    },
  };
}
