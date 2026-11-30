import {
  BackSide,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type WebGLRenderer,
} from "three";

// The sky and its light: a dome painted by a shader (the season's or the Archon's colours from zenith to horizon, a sun with a soft halo
// bright enough to bloom, and drifting fbm clouds), a warm key sun that casts soft shadows around the wanderer, a cool sky fill, distance
// fog in the horizon's colour, and the same sky captured into an environment map so every surface reflects the light it stands in.
export interface SkyLook {
  readonly bottom: string;
  readonly clouds: number;
  readonly mist: string;
  readonly sunHeight: number;
  readonly top: string;
}

const domeVertex = `
varying vec3 vDirection;
void main() {
  vDirection = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position.z = gl_Position.w;
}`;

const domeFragment = `
uniform vec3 top;
uniform vec3 bottom;
uniform vec3 sunDirection;
uniform float clouds;
uniform float time;
varying vec3 vDirection;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; } return v; }
void main() {
  vec3 d = normalize(vDirection);
  float h = d.y;
  vec3 colour = mix(bottom, top, pow(clamp(h, 0.0, 1.0), 0.55));
  colour = mix(colour, bottom * 0.55, smoothstep(0.0, -0.25, h));
  float s = max(dot(d, normalize(sunDirection)), 0.0);
  colour += vec3(1.0, 0.86, 0.62) * (pow(s, 900.0) * 9.0 + pow(s, 14.0) * 0.35);
  vec2 p = d.xz / max(h, 0.06);
  float c = fbm(p * 0.9 + vec2(time * 0.006, 0.0));
  float cover = smoothstep(0.62 - clouds * 0.25, 0.86, c) * smoothstep(0.02, 0.22, h);
  colour = mix(colour, mix(bottom, vec3(1.0), 0.65) * (0.75 + 0.35 * s), cover * 0.85);
  gl_FragColor = vec4(colour, 1.0);
}`;

export interface Sky {
  readonly dome: Mesh;
  readonly fill: HemisphereLight;
  // Points the sun's shadows at the place the camera looks, so they are sharp where the eye is.
  follow(x: number, y: number, z: number): void;
  set(look: SkyLook, renderer: WebGLRenderer | null): void;
  readonly sun: DirectionalLight;
  tick(time: number): void;
}

const tint = (value: string): Vector3 => {
  const colour = new Color(value);
  return new Vector3(colour.r, colour.g, colour.b);
};

export function createSky(scene: Scene): Sky {
  const uniforms = {
    bottom: { value: tint("#f6d6b8") },
    clouds: { value: 0.4 },
    sunDirection: { value: new Vector3(0.4, 0.5, -0.3) },
    time: { value: 0 },
    top: { value: tint("#7fb4d8") },
  };
  const material = new ShaderMaterial({
    depthWrite: false,
    fragmentShader: domeFragment,
    side: BackSide,
    uniforms,
    vertexShader: domeVertex,
  });
  const dome = new Mesh(new SphereGeometry(5_000, 48, 24), material);
  dome.frustumCulled = false;
  dome.renderOrder = -1;
  scene.add(dome);
  const sun = new DirectionalLight("#fff1d6", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2_048, 2_048);
  const shadowCamera = sun.shadow.camera;
  shadowCamera.left = -45;
  shadowCamera.right = 45;
  shadowCamera.top = 45;
  shadowCamera.bottom = -45;
  shadowCamera.near = 1;
  shadowCamera.far = 400;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  const fill = new HemisphereLight("#bcd4ff", "#4a3f35", 0.7);
  scene.add(fill);
  scene.fog = new Fog("#e9d9cf", 400, 9_000);
  const direction = new Vector3(0.4, 0.5, -0.3).normalize();
  let lookKey = "";
  return {
    dome,
    fill,
    follow(x, y, z) {
      dome.position.set(x, y, z);
      sun.target.position.set(x, y, z);
      sun.position.set(
        x + direction.x * 160,
        y + direction.y * 160,
        z + direction.z * 160,
      );
    },
    set(look, renderer) {
      const key = JSON.stringify(look);
      if (key === lookKey) return;
      lookKey = key;
      uniforms.top.value = tint(look.top);
      uniforms.bottom.value = tint(look.bottom);
      uniforms.clouds.value = look.clouds;
      direction.set(0.45, Math.max(0.12, look.sunHeight), -0.35).normalize();
      uniforms.sunDirection.value = direction.clone();
      fill.color.set(look.top);
      if (scene.fog instanceof Fog) scene.fog.color.set(look.mist);
      if (renderer === null) return;
      const capture = new Scene();
      capture.add(new Mesh(dome.geometry, material));
      const pmrem = new PMREMGenerator(renderer);
      scene.environment?.dispose();
      scene.environment = pmrem.fromScene(capture, 0.04).texture;
      pmrem.dispose();
    },
    sun,
    tick(time) {
      uniforms.time.value = time;
    },
  };
}
