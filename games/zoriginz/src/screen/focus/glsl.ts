// The Focus-Horizon fragment shader: the 4K-to-low-resolution focal dissolve. Five depth layers (sky, far, mid, focal, front) arrive as
// textures with mipmaps. Near the focal point the focal layer is read at mip 0, at the screen's own pixels; away from it, and the deeper a
// layer lies, a pixel is read from a blurrier mip, its coordinates bent by drifting noise (wet pigment bleeding), its edges darkened where
// colour pools against the paper, its colours dithered into a few flat fields and washed toward the mist. An Archon's aura bends the whole
// frame: silver echoes rippling out from it, solar heat haze and sun-rings, or Verdant's aurora and liquid mirror. Written once and given a
// header for WebGL 2 (GLSL ES 3.00) or WebGL 1 (GLSL ES 1.00, reading mips with the texture LOD extension where it exists, or a bias).
export const uniformNames = [
  "u_alphaFade",
  "u_aspect",
  "u_aura",
  "u_auraStrength",
  "u_depth",
  "u_fade",
  "u_far",
  "u_focal",
  "u_focus",
  "u_front",
  "u_maxLod",
  "u_mid",
  "u_mist",
  "u_motion",
  "u_radial",
  "u_radius",
  "u_sky",
  "u_skyDepth",
  "u_time",
] as const;
export type UniformName = (typeof uniformNames)[number];

// The samplers, in the texture units they are bound to.
export const samplerOrder = [
  "u_sky",
  "u_far",
  "u_mid",
  "u_focal",
  "u_front",
] as const;

const vertexBody = `
void main() {
  v_uv = vec2(a_position.x * 0.5 + 0.5, 0.5 - a_position.y * 0.5);
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

export const vertexSource = (webgl2: boolean): string =>
  webgl2
    ? `#version 300 es\nin vec2 a_position;\nout vec2 v_uv;${vertexBody}`
    : `attribute vec2 a_position;\nvarying vec2 v_uv;${vertexBody}`;

const header2 = `#version 300 es
precision highp float;
precision highp int;
in vec2 v_uv;
out vec4 fragColor;
#define TEX(s, uv, lod) textureLod(s, uv, lod)
#define FRAG fragColor
`;

const header1 = `#extension GL_EXT_shader_texture_lod : enable
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv;
#ifdef GL_EXT_shader_texture_lod
#define TEX(s, uv, lod) texture2DLodEXT(s, uv, lod)
#else
#define TEX(s, uv, lod) texture2D(s, uv, lod)
#endif
#define FRAG gl_FragColor
`;

const body = `
uniform sampler2D u_sky;
uniform sampler2D u_far;
uniform sampler2D u_mid;
uniform sampler2D u_focal;
uniform sampler2D u_front;
uniform vec2 u_focus;
uniform float u_aspect;
uniform float u_time;
uniform float u_motion;
uniform float u_radius;
uniform float u_fade;
uniform vec3 u_mist;
uniform float u_skyDepth;
uniform vec4 u_depth;
uniform vec4 u_radial;
uniform vec4 u_alphaFade;
uniform float u_maxLod;
uniform int u_aura;
uniform float u_auraStrength;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

// 0 inside the crisp zone; the layer's depth plus its share of the distance from the focal point beyond it.
float dissolveFor(float depth, float radial, vec2 uv) {
  vec2 d = (uv - u_focus) * vec2(u_aspect, 1.0);
  return clamp(depth + radial * smoothstep(u_radius, u_fade, length(d)), 0.0, 1.0);
}

// One layer, read through the painterly dissolve. Textures hold premultiplied alpha.
vec4 painterly(sampler2D tex, vec2 uv, float d, float alphaFade, float seed) {
  float t = u_time * u_motion;
  vec2 warp = vec2(fbm(uv * 7.0 + seed + t * 0.015), fbm(uv * 7.0 - seed + 3.1 - t * 0.012)) - 0.5;
  vec2 st = uv + warp * d * 0.018;
  float lod = d * u_maxLod;
  vec4 c = TEX(tex, st, lod);
  vec4 wide = TEX(tex, st, min(lod + 1.5, u_maxLod + 1.0));
  float rim = clamp((c.a - wide.a) * 3.0, 0.0, 1.0);
  c.rgb *= 1.0 - rim * d * 0.22;
  float grain = hash21(floor(uv * vec2(900.0, 520.0)));
  c.rgb *= 1.0 - d * 0.09 * (grain - 0.5);
  float steps = mix(256.0, 9.0, d);
  vec3 straight = c.rgb / max(c.a, 0.004);
  straight = floor(straight * steps + grain * 0.5 * d) / steps;
  straight = mix(straight, u_mist, d * 0.34);
  return vec4(straight * c.a, c.a) * (1.0 - alphaFade * d);
}

vec2 auraWarp(vec2 uv) {
  float t = u_time * u_motion;
  if (u_aura == 2) {
    float rise = smoothstep(0.95, 0.2, uv.y);
    return uv + vec2(sin(uv.y * 64.0 + t * 3.1), cos(uv.x * 47.0 + t * 2.3)) * 0.0022 * u_auraStrength * rise * u_motion;
  }
  if (u_aura == 1) {
    vec2 d = (uv - u_focus) * vec2(u_aspect, 1.0);
    float r = length(d);
    float ring = sin(r * 42.0 - t * 1.6) * exp(-r * 3.0);
    return uv + normalize(d + 0.00001) * ring * 0.0025 * u_auraStrength;
  }
  return uv;
}

vec2 mirror(vec2 uv) {
  if (u_aura != 3 || uv.y < 0.86) return uv;
  float ripple = sin(uv.y * 160.0 - u_time * u_motion * 2.0) * 0.003;
  return vec2(uv.x + ripple, 1.72 - uv.y);
}

vec3 auraGrade(vec3 rgb, vec2 uv, float dFocal) {
  float t = u_time * u_motion;
  if (u_aura == 1) {
    float g = dot(rgb, vec3(0.299, 0.587, 0.114));
    return mix(rgb, vec3(g) * vec3(0.92, 0.96, 1.08), u_auraStrength * 0.85 * (0.35 + 0.65 * dFocal));
  }
  if (u_aura == 2) {
    vec2 d = (uv - vec2(u_focus.x, u_focus.y - 0.18)) * vec2(u_aspect, 1.0);
    float r = length(d);
    float rings = smoothstep(0.03, 0.0, abs(r - 0.22)) * 0.35 + smoothstep(0.02, 0.0, abs(r - 0.31)) * 0.2;
    return mix(rgb, rgb * vec3(1.18, 0.98, 0.72), u_auraStrength * 0.7) + vec3(1.0, 0.62, 0.25) * u_auraStrength * rings;
  }
  if (u_aura == 3) {
    float band = fbm(vec2(uv.x * 3.0 + t * 0.05, uv.y * 9.0));
    float ribbon = smoothstep(0.55, 0.75, band) * smoothstep(0.6, 0.05, uv.y);
    return rgb + vec3(0.25, 0.95, 0.7) * ribbon * 0.35 * u_auraStrength;
  }
  return rgb;
}

void main() {
  vec2 uv = mirror(auraWarp(v_uv));
  float dFocal = dissolveFor(u_depth.z, u_radial.z, uv);
  vec4 c = painterly(u_sky, uv, dissolveFor(u_skyDepth, u_radial.x * 0.5, uv), 0.0, 1.7);
  vec4 far = painterly(u_far, uv, dissolveFor(u_depth.x, u_radial.x, uv), u_alphaFade.x, 2.3);
  c = far + c * (1.0 - far.a);
  vec4 mid = painterly(u_mid, uv, dissolveFor(u_depth.y, u_radial.y, uv), u_alphaFade.y, 3.9);
  c = mid + c * (1.0 - mid.a);
  vec4 focal = painterly(u_focal, uv, dFocal, u_alphaFade.z, 5.1);
  c = focal + c * (1.0 - focal.a);
  vec4 front = painterly(u_front, uv, dissolveFor(u_depth.w, u_radial.w, uv), u_alphaFade.w, 6.7);
  c = front + c * (1.0 - front.a);
  vec3 rgb = auraGrade(c.rgb, uv, dFocal);
  if (u_aura == 3 && v_uv.y > 0.86) rgb = mix(rgb, rgb * vec3(0.7, 1.0, 0.95), 0.35);
  vec2 e = (v_uv - 0.5) * vec2(u_aspect, 1.0);
  rgb = mix(rgb, u_mist, smoothstep(0.75, 1.15, length(e)) * 0.5);
  FRAG = vec4(rgb, 1.0);
}
`;

export const fragmentSource = (webgl2: boolean): string =>
  (webgl2 ? header2 : header1) + body;
