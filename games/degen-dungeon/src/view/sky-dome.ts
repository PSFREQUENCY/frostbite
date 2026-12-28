import {
  BackSide,
  Color,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";

// The sky as a dome round the camera instead of one flat colour: the era's sky at the horizon (where the fog meets it, so the far city
// fades into it), deepening overhead, with a glow round the sun in the day's key light.
const vertexShader = /* glsl */ `
  varying vec3 vWay;
  void main() {
    vWay = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const fragmentShader = /* glsl */ `
  uniform vec3 uHorizon; uniform vec3 uTop; uniform vec3 uGlow; uniform vec3 uSun;
  varying vec3 vWay;
  void main() {
    vec3 way = normalize(vWay);
    float up = clamp(way.y, 0.0, 1.0);
    vec3 colour = mix(uHorizon, uTop, pow(up, 0.55));
    float near = max(0.0, dot(way, normalize(uSun)));
    colour += uGlow * (pow(near, 12.0) * 0.6 + pow(near, 3.0) * 0.18) * (1.0 - up * 0.5);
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
const deep = new Color("#1a2a5c");
const midnight = new Color("#02040e");

export function buildSkyDome(): SkyDome {
  const uniforms = {
    uGlow: { value: new Color() },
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
      root.position.set(x, 0, z);
    },
  };
}
