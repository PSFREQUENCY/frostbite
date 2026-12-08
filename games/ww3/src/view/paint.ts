import { Vector2 } from "three";

// The oil painting over everything: a Kuwahara filter turns the clay render into flat brush strokes of colour; a thin brown ink line
// follows strong edges; the strokes catch light like impasto; a canvas weave shows through; the grade warms the highlights to gold and
// cools the shadows to the book's purple and teal; a soft vignette and grain finish it. A flash uniform lights the frame for a slam
// or a three-count (`flashColour`), and fades in the view.

export const paintShader = {
  fragmentShader: `
uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float radius;
uniform float spacing;
uniform float strength;
uniform float ink;
uniform float time;
uniform float flash;
uniform vec3 flashColour;
varying vec2 vUv;

vec3 sampleAt(vec2 offset) { return texture2D(tDiffuse, vUv + offset / resolution).rgb; }
vec3 brushAt(vec2 offset) { return texture2D(tDiffuse, vUv + offset * spacing / resolution).rgb; }
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

// The mean of the quadrant (of four overlapping squares round the pixel) whose colours vary least.
vec3 kuwahara() {
  int r = int(radius);
  vec3 bestMean = sampleAt(vec2(0.0));
  float bestVariance = 1e9;
  for (int q = 0; q < 4; q++) {
    vec2 sign2 = vec2(q == 1 || q == 3 ? 1.0 : -1.0, q >= 2 ? 1.0 : -1.0);
    vec3 sum = vec3(0.0);
    vec3 squares = vec3(0.0);
    float count = 0.0;
    for (int x = 0; x <= 4; x++) {
      for (int y = 0; y <= 4; y++) {
        if (x > r || y > r) continue;
        vec3 c = brushAt(vec2(float(x), float(y)) * sign2);
        sum += c;
        squares += c * c;
        count += 1.0;
      }
    }
    vec3 mean = sum / count;
    vec3 spread = abs(squares / count - mean * mean);
    float variance = spread.r + spread.g + spread.b;
    if (variance < bestVariance) { bestVariance = variance; bestMean = mean; }
  }
  return bestMean;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec3 base = sampleAt(vec2(0.0));
  vec3 painted = radius > 0.5 ? mix(base, kuwahara(), strength) : base;
  // Ink: where the light changes sharply, a thin warm brown line.
  float gx = luma(sampleAt(vec2(1.0, 0.0))) - luma(sampleAt(vec2(-1.0, 0.0)));
  float gy = luma(sampleAt(vec2(0.0, 1.0))) - luma(sampleAt(vec2(0.0, -1.0)));
  float edge = smoothstep(0.1, 0.32, length(vec2(gx, gy)));
  painted = mix(painted, painted * vec3(0.36, 0.22, 0.16), edge * ink);
  // Impasto: strokes lit from the top left.
  float relief = (gx - gy) * 0.5;
  painted += vec3(1.0, 0.86, 0.62) * clamp(relief, -0.08, 0.12) * strength;
  // Canvas weave.
  vec2 cell = gl_FragCoord.xy * 0.55;
  float weave = (sin(cell.x * 3.14159) * sin(cell.y * 3.14159)) * 0.5 + 0.5;
  painted *= 0.955 + weave * 0.06 * strength;
  // Grade: gold in the light, purple and teal in the dark, a little richer colour.
  float l = luma(painted);
  vec3 shadowInk = vec3(0.16, 0.11, 0.30);
  vec3 lightGold = vec3(1.06, 0.98, 0.86);
  painted = mix(painted + shadowInk * (1.0 - smoothstep(0.0, 0.45, l)) * 0.35, painted * lightGold, smoothstep(0.45, 1.0, l));
  painted = mix(vec3(luma(painted)), painted, 1.16);
  // Vignette and a little grain.
  vec2 centred = vUv - 0.5;
  painted *= 1.0 - dot(centred, centred) * 0.85;
  painted += (hash(gl_FragCoord.xy + time) - 0.5) * 0.025;
  // A flash up to 1 tints the picture; past 1 (fate's light) it whites it out entirely.
  painted = mix(painted, flashColour, clamp(flash, 0.0, 1.0) * 0.55 + clamp(flash - 1.0, 0.0, 1.0) * 0.45);
  gl_FragColor = vec4(clamp(painted, 0.0, 1.0), 1.0);
}`,
  name: "WW3OilPaint",
  uniforms: {
    flash: { value: 0 },
    flashColour: { value: [1, 1, 1] },
    ink: { value: 0.8 },
    radius: { value: 3 },
    spacing: { value: 1.5 },
    resolution: { value: new Vector2(640, 360) },
    strength: { value: 0.85 },
    tDiffuse: { value: null },
    time: { value: 0 },
  },
  vertexShader: `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
};
