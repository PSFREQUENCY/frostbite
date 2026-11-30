import { ShaderMaterial, Vector2, Vector3, type Texture } from "three";

// The Focus-Horizon dissolve in three dimensions: a full-screen pass over the rendered scene that keeps the focal subject (the wanderer, or
// the soul they deal with, or the Archon) crisp at the screen's full resolution and lets everything nearer or farther, and everything far
// from it across the screen, melt into a painterly wash. It reads the frame's depth to know how far each pixel lies from the focal plane,
// then reads the colour from a blurrier mip the farther it is, bent by drifting noise (wet pigment), dithered into a few flat fields and
// washed toward the mist. The same blurry mips give a soft bloom to anything bright (lanterns, forge fire, glyphs). An Archon's aura bends
// and grades the whole frame: silver echoes, solar heat haze and sun-rings, or aurora over a liquid mirror. Tone mapping and the output
// colour space are applied here, last, by three's own shader chunks. It is written for WebGL 2 (GLSL ES 3.00, read through three's usual
// prefix, which names the output and turns `varying` into `in` and `out`), so it can read mips with `textureLod`.
export const focusUniformNames = [
  "aspect",
  "aura",
  "auraStrength",
  "bloom",
  "cameraFar",
  "cameraNear",
  "focus",
  "focusDepth",
  "focusRange",
  "maxLod",
  "mist",
  "motion",
  "tColor",
  "tDepth",
  "time",
] as const;

const vertexShader = `
out vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const fragmentShader = `
#include <common>
#include <packing>
in vec2 vUv;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform float cameraNear;
uniform float cameraFar;
uniform vec2 focus;
uniform float focusDepth;
uniform float focusRange;
uniform float aspect;
uniform float time;
uniform float motion;
uniform float maxLod;
uniform float bloom;
uniform vec3 mist;
uniform int aura;
uniform float auraStrength;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

vec2 auraWarp(vec2 uv) {
  float t = time * motion;
  if (aura == 2) {
    float rise = smoothstep(0.95, 0.2, uv.y);
    return uv + vec2(sin(uv.y * 64.0 + t * 3.1), cos(uv.x * 47.0 + t * 2.3)) * 0.0022 * auraStrength * rise * motion;
  }
  if (aura == 1) {
    vec2 d = (uv - focus) * vec2(aspect, 1.0);
    float r = length(d);
    return uv + normalize(d + 0.00001) * sin(r * 42.0 - t * 1.6) * exp(-r * 3.0) * 0.0025 * auraStrength;
  }
  return uv;
}

vec2 mirror(vec2 uv) {
  if (aura != 3 || uv.y > 0.14) return uv;
  return vec2(uv.x + sin(uv.y * 160.0 - time * motion * 2.0) * 0.003, 0.28 - uv.y);
}

vec3 auraGrade(vec3 rgb, vec2 uv, float d) {
  float t = time * motion;
  if (aura == 1) {
    float g = dot(rgb, vec3(0.299, 0.587, 0.114));
    return mix(rgb, vec3(g) * vec3(0.92, 0.96, 1.08), auraStrength * 0.85 * (0.35 + 0.65 * d));
  }
  if (aura == 2) {
    float r = length((uv - vec2(focus.x, focus.y + 0.18)) * vec2(aspect, 1.0));
    float rings = smoothstep(0.03, 0.0, abs(r - 0.22)) * 0.35 + smoothstep(0.02, 0.0, abs(r - 0.31)) * 0.2;
    return mix(rgb, rgb * vec3(1.18, 0.98, 0.72), auraStrength * 0.7) + vec3(1.0, 0.62, 0.25) * auraStrength * rings;
  }
  if (aura == 3) {
    float ribbon = smoothstep(0.55, 0.75, fbm(vec2(uv.x * 3.0 + t * 0.05, uv.y * 9.0))) * smoothstep(0.4, 0.95, uv.y);
    return rgb + vec3(0.25, 0.95, 0.7) * ribbon * 0.35 * auraStrength;
  }
  return rgb;
}

void main() {
  vec2 uv = mirror(auraWarp(vUv));
  float depth = texture(tDepth, uv).x;
  float distance = -perspectiveDepthToViewZ(depth, cameraNear, cameraFar);
  float off = abs(distance - focusDepth);
  float byDepth = smoothstep(focusRange, focusRange * 6.0 + 60.0, off);
  float byScreen = smoothstep(0.3, 1.0, length((uv - focus) * vec2(aspect, 1.0)));
  float sky = step(0.99995, depth);
  float d = mix(clamp(byDepth * 0.62 + byScreen * 0.28, 0.0, 0.78), 0.22 + byScreen * 0.12, sky);
  float t = time * motion;
  vec2 warp = vec2(fbm(uv * 7.0 + t * 0.015), fbm(uv * 7.0 + 3.1 - t * 0.012)) - 0.5;
  vec2 st = uv + warp * d * 0.014;
  float lod = d * maxLod;
  vec3 c = textureLod(tColor, st, lod).rgb;
  vec3 wide = textureLod(tColor, st, min(lod + 1.5, maxLod + 1.0)).rgb;
  float rim = clamp(length(c - wide) * 1.5, 0.0, 1.0);
  c *= 1.0 - rim * d * 0.18;
  float grain = hash21(floor(uv * vec2(900.0, 520.0)));
  c *= 1.0 - d * 0.08 * (grain - 0.5);
  float steps = mix(512.0, 14.0, d);
  c = floor(c * steps + grain * 0.5 * d) / steps;
  c = mix(c, mist, d * 0.22);
  vec3 glow = max(textureLod(tColor, uv, 4.5).rgb - 0.85, 0.0) + max(textureLod(tColor, uv, 2.5).rgb - 1.0, 0.0) * 0.6;
  vec3 rgb = auraGrade(c + glow * bloom, uv, d);
  rgb = mix(rgb, mist, smoothstep(0.78, 1.2, length((vUv - 0.5) * vec2(aspect, 1.0))) * 0.3);
  gl_FragColor = vec4(rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// A type, not an interface, so it can stand where three expects a map of uniforms.
export type FocusUniforms = {
  readonly aspect: { value: number };
  readonly aura: { value: number };
  readonly auraStrength: { value: number };
  readonly bloom: { value: number };
  readonly cameraFar: { value: number };
  readonly cameraNear: { value: number };
  readonly focus: { value: Vector2 };
  readonly focusDepth: { value: number };
  readonly focusRange: { value: number };
  readonly maxLod: { value: number };
  readonly mist: { value: Vector3 };
  readonly motion: { value: number };
  readonly tColor: { value: Texture | null };
  readonly tDepth: { value: Texture | null };
  readonly time: { value: number };
};

export function createFocusMaterial(): ShaderMaterial & {
  uniforms: FocusUniforms;
} {
  const uniforms: FocusUniforms = {
    aspect: { value: 16 / 9 },
    aura: { value: 0 },
    auraStrength: { value: 0 },
    bloom: { value: 0.9 },
    cameraFar: { value: 6_000 },
    cameraNear: { value: 0.1 },
    focus: { value: new Vector2(0.5, 0.5) },
    focusDepth: { value: 6 },
    focusRange: { value: 3 },
    maxLod: { value: 4.5 },
    mist: { value: new Vector3(0.8, 0.82, 0.86) },
    motion: { value: 1 },
    tColor: { value: null },
    tDepth: { value: null },
    time: { value: 0 },
  };
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    fragmentShader,
    uniforms,
    vertexShader,
  });
  return Object.assign(material, { uniforms });
}

export const focusSources = { fragmentShader, vertexShader } as const;
