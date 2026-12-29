// What a surface is made of, seen close: a height for each weave (wood's grain, cloth's threads, leather's creases, stone's grit, brushed
// metal, a rug's pile, a leaf), used to turn the light a little and to vary the colour. It fades out as it gets smaller than a pixel. The
// numbers are the maker's (`art/kit/forge.py`).
export const weaveCode = `
float kitHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float kitNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(kitHash(i), kitHash(i + vec2(1.0, 0.0)), f.x), mix(kitHash(i + vec2(0.0, 1.0)), kitHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec2 kitFlat(vec3 p, vec3 n) {
  vec3 a = abs(n);
  return a.y > a.x && a.y > a.z ? p.xz : a.x > a.z ? p.zy : p.xy;
}
// x: height, y: how much lighter or darker, z: how big one thread is (metres).
vec3 kitWeave(float kind, vec2 p) {
  if (kind < 0.5) return vec3(0.0, 0.0, 0.01);
  if (kind < 1.5) {
    float wave = kitNoise(p * vec2(1.6, 9.0)) * 3.0;
    float ring = sin((p.y * 34.0 + wave) * 2.0) * 0.5 + 0.5;
    float fibre = kitNoise(p * vec2(14.0, 420.0));
    return vec3(fibre * 0.0004, (ring - 0.5) * 0.24 + (fibre - 0.5) * 0.22, 0.01);
  }
  if (kind < 2.5) {
    vec2 t = p * 260.0;
    float over = mod(floor(t.x) + floor(t.y), 2.0);
    float h = over > 0.5 ? sin(fract(t.y) * 3.1416) : sin(fract(t.x) * 3.1416);
    return vec3(h * 0.0009, (h - 0.5) * 0.22 + (kitNoise(p * 9.0) - 0.5) * 0.1, 0.004);
  }
  if (kind < 3.5) {
    float h = kitNoise(p * 210.0) * 0.6 + kitNoise(p * 90.0) * 0.4;
    return vec3(h * 0.0011, (kitNoise(p * 7.0) - 0.5) * 0.16, 0.006);
  }
  if (kind < 4.5) {
    float h = kitNoise(p * 160.0) * 0.5 + kitNoise(p * 38.0) * 0.5;
    return vec3(h * 0.0022, (kitNoise(p * 3.0) - 0.5) * 0.2 + (kitNoise(p * 120.0) - 0.5) * 0.16, 0.012);
  }
  if (kind < 5.5) {
    float h = kitNoise(p * vec2(8.0, 700.0));
    return vec3(h * 0.0003, (h - 0.5) * 0.12, 0.004);
  }
  if (kind < 6.5) {
    float h = kitNoise(p * 190.0);
    return vec3(h * 0.004, (h - 0.5) * 0.45, 0.008);
  }
  float vein = abs(sin(p.y * 60.0 + abs(p.x) * 40.0));
  return vec3(vein * 0.0008, (vein - 0.5) * 0.14, 0.02);
}
// Turns a normal (in the camera's space) by a height, as the picture sees it change from one pixel to the next.
vec3 kitBump(vec3 seen, vec3 n, float height, float front) {
  vec3 dx = dFdx(seen); vec3 dy = dFdy(seen);
  vec3 r1 = cross(dy, n); vec3 r2 = cross(n, dx);
  float det = dot(dx, r1) * front;
  vec3 slope = sign(det) * (dFdx(height) * r1 + dFdy(height) * r2);
  return normalize(abs(det) * n - slope);
}
`;
