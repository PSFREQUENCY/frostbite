import {
  AdditiveBlending,
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  LatheGeometry,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  type Texture,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// A paper sky lantern as it really is: a tall bag of oiled rice paper on a bamboo hoop, creased along its seams and puffed out by the heat,
// with a wad of wax alight on a cross of wire under it. The paper is lit from inside, hottest low down by the flame and dim at its crown,
// and both flicker together. Everything is drawn by its own shaders, many at a time.
const flicker = `
float lanternFlicker(float t, float who) {
  return 0.86 + 0.09 * sin(t * 11.0 + who * 17.0) + 0.05 * sin(t * 23.0 + who * 5.0) + 0.05 * sin(t * 5.3 + who * 31.0);
}`;
const place = `
#ifdef USE_INSTANCING
  mat4 whole = modelMatrix * instanceMatrix;
  vWho = fract(instanceMatrix[3].x * 0.371 + float(gl_InstanceID) * 0.618);
#else
  mat4 whole = modelMatrix;
  vWho = 0.5;
#endif
`;

// The bag, one metre tall: its mouth at 0, square-shouldered, its seams a little drawn in.
export function bagShape(around: number, rows: number): BufferGeometry {
  const profile = [
    [0.27, 0],
    [0.3, 0.06],
    [0.345, 0.3],
    [0.375, 0.58],
    [0.36, 0.8],
    [0.27, 0.94],
    [0.12, 0.995],
    [0.001, 1],
  ] as const;
  const step = (profile.length - 1) / rows;
  const points = Array.from({ length: rows + 1 }, (_, k) => {
    const at = Math.min(profile.length - 1, k * step);
    const low = Math.min(profile.length - 2, Math.floor(at));
    const [r0, y0] = profile[low] ?? [0, 0];
    const [r1, y1] = profile[low + 1] ?? [0, 0];
    const part = at - low;
    return new Vector2(r0 + (r1 - r0) * part, y0 + (y1 - y0) * part);
  });
  return new LatheGeometry(points, around);
}
export const paperSkin = (): ShaderMaterial =>
  new ShaderMaterial({
    fog: false,
    fragmentShader: `
varying vec2 vUv; varying float vHigh; varying float vWho; varying vec3 vFace; varying vec3 vEye;
uniform float uTime; uniform sampler2D uWords; uniform float uWritten;
${flicker}
float r(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float n(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(r(i), r(i + vec2(1.0, 0.0)), f.x), mix(r(i + vec2(0.0, 1.0)), r(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  float burn = lanternFlicker(uTime, vWho);
  // Four sheets, pasted: each seam a double thickness, darker, with creases fanning from it.
  float sheet = fract(vUv.x * 4.0);
  float seam = smoothstep(0.045, 0.02, min(sheet, 1.0 - sheet));
  float crease = n(vec2(vUv.x * 46.0 + vWho * 9.0, vHigh * 5.0)) * 0.6 + n(vec2(vUv.x * 120.0, vHigh * 9.0)) * 0.4;
  float fibre = n(vec2(vUv.x * 300.0, vHigh * 60.0));
  float near = exp(-pow((vHigh - 0.12) * 2.3, 2.0));
  float light = (0.2 + 0.95 * near) * burn;
  light *= 0.84 + 0.24 * crease + 0.08 * fibre;
  light *= 1.0 - 0.34 * seam;
  // Seen edge on the paper is thicker, and deeper in colour.
  float edge = pow(1.0 - abs(dot(normalize(vFace), normalize(vEye))), 2.0);
  vec3 warm = mix(vec3(0.86, 0.2, 0.03), vec3(1.0, 0.62, 0.2), smoothstep(0.12, 0.75, light));
  warm = mix(warm, vec3(1.0, 0.9, 0.62), smoothstep(0.7, 1.2, light));
  vec3 look = warm * light * (1.35 - 0.45 * edge);
  if (uWritten > 0.5) {
    vec4 ink = texture2D(uWords, vec2(vUv.x * 2.0, vHigh));
    look *= mix(vec3(1.0), vec3(0.16, 0.05, 0.02), ink.a);
  }
  // The hoop of split bamboo round the mouth.
  look = mix(look, vec3(0.2, 0.09, 0.03) * (0.6 + burn), smoothstep(0.03, 0.015, vHigh));
  gl_FragColor = vec4(look, 1.0);
}`,
    side: DoubleSide,
    toneMapped: false,
    uniforms: {
      uTime: { value: 0 },
      uWords: { value: null },
      uWritten: { value: 0 },
    },
    vertexShader: `
varying vec2 vUv; varying float vHigh; varying float vWho; varying vec3 vFace; varying vec3 vEye; uniform float uTime;
void main() {
  ${place}
  vUv = uv; vHigh = position.y;
  vec3 p = position;
  // Drawn in at the seams, and breathing with the hot air.
  float a = uv.x * 25.1327;
  p.xz *= 1.0 + (0.035 * abs(sin(a * 0.5)) - 0.02) * smoothstep(0.0, 0.3, p.y) + 0.012 * sin(uTime * 2.1 + vWho * 20.0 + p.y * 6.0);
  vec4 at = whole * vec4(p, 1.0);
  vFace = mat3(whole) * normal;
  vEye = cameraPosition - at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`,
  });
export function writeOn(skin: ShaderMaterial, words: Texture): void {
  const { uWords, uWritten } = skin.uniforms;
  if (uWords !== undefined) uWords.value = words;
  if (uWritten !== undefined) uWritten.value = 1;
}

// The flame under the mouth: two leaves of fire crossed, tall and pointed, with a blue root.
export function flameShape(): BufferGeometry {
  const leaf = (turn: number): BufferGeometry =>
    new PlaneGeometry(0.2, 0.34, 1, 5).translate(0, 0.13, 0).rotateY(turn);
  return (
    mergeGeometries([leaf(0), leaf(Math.PI / 2)]) ??
    new BufferGeometry().setAttribute(
      "position",
      new Float32BufferAttribute([], 3),
    )
  );
}
export const flameSkin = (): ShaderMaterial =>
  new ShaderMaterial({
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
    fragmentShader: `
varying vec2 vUv; varying float vWho; uniform float uTime;
${flicker}
void main() {
  float y = vUv.y;
  float sway = sin(uTime * 9.0 + y * 5.0 + vWho * 30.0) * 0.1 * y;
  float wide = 0.42 * pow(1.0 - y, 0.7) * smoothstep(-0.05, 0.22, y);
  float x = abs(vUv.x - 0.5 + sway);
  float body = smoothstep(wide, wide * 0.35, x) * smoothstep(1.0, 0.75, y);
  float heart = smoothstep(wide * 0.55, 0.0, x) * smoothstep(0.8, 0.2, y);
  vec3 look = vec3(1.0, 0.42, 0.06) * body + vec3(1.0, 0.85, 0.45) * heart + vec3(0.1, 0.25, 0.9) * body * smoothstep(0.2, 0.0, y) * 0.8;
  gl_FragColor = vec4(look * lanternFlicker(uTime, vWho) * 1.4, body);
}`,
    side: DoubleSide,
    toneMapped: false,
    transparent: true,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
varying vec2 vUv; varying float vWho;
void main() { ${place} vUv = uv; gl_Position = projectionMatrix * viewMatrix * whole * vec4(position, 1.0); }`,
  });

// The soft light in the air round one, always facing whoever looks.
export const haloSkin = (): ShaderMaterial =>
  new ShaderMaterial({
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
    fragmentShader: `
varying vec2 vUv; varying float vWho; uniform float uTime;
${flicker}
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float glow = pow(max(0.0, 1.0 - d), 2.6);
  gl_FragColor = vec4(vec3(1.0, 0.5, 0.16) * glow * 0.34 * lanternFlicker(uTime, vWho), glow);
}`,
    toneMapped: false,
    transparent: true,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
varying vec2 vUv; varying float vWho;
void main() {
  ${place}
  vUv = uv;
  float size = length(whole[0].xyz);
  vec4 at = viewMatrix * vec4(whole[3].xyz + vec3(0.0, 0.42 * size, 0.0), 1.0);
  at.xy += position.xy * size;
  gl_Position = projectionMatrix * at;
}`,
  });
