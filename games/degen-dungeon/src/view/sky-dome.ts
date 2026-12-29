import {
  BackSide,
  Color,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";

import { shaderTime } from "./models/shaders.ts";

// The sky as a dome round the camera instead of one flat colour: the era's sky at the horizon (where the fog meets it, so the far city
// fades into it), deepening overhead, with clouds drifting over and a glow round the sun in the day's key light.
const vertexShader = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const fragmentShader = /* glsl */ `
  uniform vec3 uHorizon; uniform vec3 uTop; uniform vec3 uGlow; uniform vec3 uSun;
  uniform float uTime; uniform float uNight;
  varying vec3 vWay;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float cloud(vec2 p) {
    float sum = 0.0; float part = 0.5;
    for (int k = 0; k < 5; k += 1) { sum += part * noise(p); p = p * 2.03 + 7.1; part *= 0.5; }
    return sum;
  }
  void main() {
    vec3 way = normalize(vWay);
    float up = clamp(way.y, 0.0, 1.0);
    vec3 colour = mix(uHorizon, uTop, pow(up, 0.55));
    float near = max(0.0, dot(way, normalize(uSun)));
    colour += uGlow * (pow(near, 12.0) * 0.6 + pow(near, 3.0) * 0.18) * (1.0 - up * 0.5);
    // Clouds on a flat ceiling far overhead, drifting, lit on the side the sun is.
    if (way.y > 0.02) {
      vec2 at = way.xz / (way.y + 0.12) * 1.3 + uTime * 0.004;
      float thick = smoothstep(0.46, 0.8, cloud(at));
      float shade = cloud(at + normalize(uSun).xz * 0.18);
      vec3 lit = mix(vec3(1.0, 0.985, 0.96), uHorizon * 0.86, smoothstep(0.35, 0.75, shade));
      lit = mix(lit, uHorizon * 1.3 + 0.01, uNight);
      colour = mix(colour, lit, thick * smoothstep(0.02, 0.2, way.y) * (0.9 - uNight * 0.6));
    }
    gl_FragColor = vec4(colour, 1.0);
    #include <colorspace_fragment>
  }
`;

export interface SkyDome {
  readonly root: Mesh;
  // The horizon's colour, the day's key light, which way the sun is, where the camera is (metres), and how dark it is (0 to 1).
  set(
    horizon: Color,
    key: Color,
    sun: Vector3,
    x: number,
    z: number,
    night: number,
  ): void;
}
const deep = new Color("#1f4f9c");
const midnight = new Color("#02040e");

export function buildSkyDome(): SkyDome {
  const uniforms = {
    uGlow: { value: new Color() },
    uNight: { value: 0 },
    uTime: shaderTime,
    uHorizon: { value: new Color() },
    uSun: { value: new Vector3(0, 1, 0) },
    uTop: { value: new Color() },
  };
  const root = new Mesh(
    new SphereGeometry(900, 32, 16),
    new ShaderMaterial({
      depthWrite: false,
      fog: false,
      fragmentShader,
      side: BackSide,
      uniforms,
      vertexShader,
    }),
  );
  root.name = "sky-dome";
  root.renderOrder = -1;
  root.frustumCulled = false;
  return {
    root,
    set(horizon, key, sun, x, z, night) {
      uniforms.uHorizon.value.copy(horizon);
      uniforms.uTop.value.copy(horizon).lerp(deep, 0.55).lerp(midnight, night);
      uniforms.uGlow.value.copy(key).multiplyScalar(1 - night * 0.8);
      uniforms.uSun.value.copy(sun);
      uniforms.uNight.value = night;
      root.position.set(x, 0, z);
    },
  };
}
