import { ShaderMaterial, Vector3 } from "three";

// Earth from the moon: seas, land in greens and browns, ice at the poles, white weather turning over them, the night side dark but for its
// cities, and a rim of blue air.
export const earthSkin = (): ShaderMaterial =>
  new ShaderMaterial({
    fog: false,
    fragmentShader: `
varying vec3 vAt; varying vec3 vUp; varying vec3 vEye; uniform vec3 uSun;
float h(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float many(vec3 p) { return n(p) * 0.5 + n(p * 2.1 + 3.0) * 0.26 + n(p * 4.3 + 7.0) * 0.14 + n(p * 9.0) * 0.1; }
void main() {
  vec3 p = normalize(vAt);
  float land = smoothstep(0.5, 0.54, many(p * 2.1 + 4.0));
  float dry = many(p * 5.0 + 11.0);
  vec3 sea = mix(vec3(0.01, 0.06, 0.2), vec3(0.02, 0.2, 0.36), many(p * 3.0));
  vec3 ground = mix(vec3(0.07, 0.2, 0.05), vec3(0.42, 0.32, 0.17), smoothstep(0.42, 0.6, dry + 0.12 - abs(p.y) * 0.25));
  vec3 look = mix(sea, ground, land);
  look = mix(look, vec3(0.9), smoothstep(0.8, 0.88, abs(p.y) + dry * 0.12));
  float cloud = smoothstep(0.5, 0.72, many(p * vec3(3.0, 5.4, 3.0) + many(p * 4.0) * 1.6));
  look = mix(look, vec3(0.95), cloud * 0.9);
  float day = smoothstep(-0.12, 0.35, dot(normalize(vUp), uSun));
  vec3 lights = vec3(1.0, 0.75, 0.35) * land * smoothstep(0.62, 0.8, n(p * 34.0)) * (1.0 - cloud);
  float rim = pow(1.0 - max(dot(normalize(vUp), normalize(vEye)), 0.0), 3.0);
  gl_FragColor = vec4(look * day * 1.25 + lights * (1.0 - day) * 0.5 + vec3(0.25, 0.55, 1.0) * rim * (0.2 + day), 1.0);
  #include <colorspace_fragment>
}`,
    uniforms: { uSun: { value: new Vector3(-0.6, 0.35, 0.72).normalize() } },
    vertexShader: `
varying vec3 vAt; varying vec3 vUp; varying vec3 vEye;
void main() {
  vAt = position; vUp = mat3(modelMatrix) * normal;
  vec4 at = modelMatrix * vec4(position, 1.0);
  vEye = cameraPosition - at.xyz;
  gl_Position = projectionMatrix * viewMatrix * at;
}`,
  });
