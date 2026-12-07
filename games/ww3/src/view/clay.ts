import {
  BackSide,
  Color,
  MeshBasicMaterial,
  MeshToonMaterial,
  Vector3,
  type MeshToonMaterialParameters,
  type WebGLProgramParametersWithUniforms,
} from "three";

// The paint every wrestler, prop and seat is drawn in, the Peaceful Savage storybook look: light falls in four painted bands (deep
// shade, shade, light, full light), skin takes softer bands blended into each other as an oil painter models a face, a warm gold rim
// catches every edge turned from the eye, and a soft brown ink line runs round each shape. Gold and chrome are bands too, with a hard
// white glint and, on anything worn as bling, tiny sparkles that twinkle and bloom. Clay thumbprints in the surface break up the band
// edges so nothing looks machined.

export interface ClayOptions extends MeshToonMaterialParameters {
  readonly rim?: number;
  readonly prints?: number;
  // 0 for hard painted bands (cloth, props), 1 for soft blended ones (skin).
  readonly soft?: number;
  // 0 for paint, 1 for gold or chrome (a glint and sparkles).
  readonly shine?: number;
}

// The clock the sparkles twinkle by, moved on by the stage every frame.
export const sparkleTime = { value: 0 };

const commonVertex = `#include <common>
varying vec3 vClayObject;
varying vec3 vClayFinish;`;

const commonFragment = `#include <common>
varying vec3 vClayObject;
varying vec3 vClayFinish;
uniform float clayPrints;
uniform float clayRim;
uniform float sparkleTime;
float clayHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float clayNoise(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(clayHash(i), clayHash(i + vec3(1,0,0)), f.x), mix(clayHash(i + vec3(0,1,0)), clayHash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(clayHash(i + vec3(0,0,1)), clayHash(i + vec3(1,0,1)), f.x), mix(clayHash(i + vec3(0,1,1)), clayHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

// Four bands, hard for cloth and props, soft for skin; x of vClayFinish says which.
const bands = `
vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) {
  float c = dot(normal, lightDirection) * 0.5 + 0.5;
  float fw = max(fwidth(c), 0.002) * 0.8;
  float hard = 0.36 + 0.23 * smoothstep(0.3 - fw, 0.3 + fw, c) + 0.25 * smoothstep(0.52 - fw, 0.52 + fw, c)
    + 0.16 * smoothstep(0.76 - fw, 0.76 + fw, c);
  float soft = mix(0.53, 1.0, smoothstep(0.12, 0.88, c));
  return vec3(mix(hard, soft, vClayFinish.x));
}`;

// Direct light in bands, and on gold and chrome (y of vClayFinish) a hard white glint where the light reflects toward the eye.
const direct = `varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; };
void RE_Direct_Toon(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal,
  const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  vec3 irradiance = getGradientIrradiance(geometryNormal, directLight.direction) * directLight.color;
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor) * (1.0 - 0.35 * vClayFinish.y);
  vec3 halfDir = normalize(directLight.direction + geometryViewDir);
  float glint = smoothstep(0.94, 0.965, dot(geometryNormal, halfDir));
  reflectedLight.directSpecular += directLight.color * glint * vClayFinish.y * 1.5;
}
void RE_IndirectDiffuse_Toon(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal,
  const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
}
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`;

const prints = `#include <normal_fragment_maps>
{
  vec3 p = vClayObject * 11.0;
  float n0 = clayNoise(p);
  vec3 grad = vec3(clayNoise(p + vec3(0.21, 0.0, 0.0)) - n0, clayNoise(p + vec3(0.0, 0.21, 0.0)) - n0,
    clayNoise(p + vec3(0.0, 0.0, 0.21)) - n0);
  normal = normalize(normal + grad * clayPrints * 3.0);
}`;

// The gold rim, the twinkle on bling, the glow of anything lit from inside, and never a broken pixel (a NaN would bloom over the frame).
const finish = `#include <dithering_fragment>
{
  float edge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
  gl_FragColor.rgb += vec3(1.0, 0.776, 0.42) * clayRim * smoothstep(0.62, 0.78, edge);
  float sparkle = clayNoise(vClayObject * 150.0 + vec3(0.0, sparkleTime * 1.9, sparkleTime * 1.3));
  gl_FragColor.rgb += vec3(1.0, 0.96, 0.84) * pow(sparkle, 22.0) * 14.0 * smoothstep(0.85, 1.0, vClayFinish.y);
  gl_FragColor.rgb += gl_FragColor.rgb * vClayFinish.z;
  if (any(isnan(gl_FragColor.rgb)) || any(isinf(gl_FragColor.rgb))) gl_FragColor.rgb = vec3(0.0);
  gl_FragColor.rgb = max(gl_FragColor.rgb, vec3(0.0));
}`;

interface Painted {
  // GLSL that sets vClayFinish (soft, shine, glow) in the vertex shader, and anything it needs declared.
  readonly declare: string;
  readonly set: string;
  readonly prints: number;
  readonly rim: number;
}

function paint(shader: WebGLProgramParametersWithUniforms, how: Painted): void {
  shader.uniforms["clayPrints"] = { value: how.prints };
  shader.uniforms["clayRim"] = { value: how.rim };
  shader.uniforms["sparkleTime"] = sparkleTime;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `${commonVertex}\n${how.declare}`)
    .replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>\nvClayObject = position;\n${how.set}`,
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", commonFragment)
    .replace("#include <gradientmap_pars_fragment>", bands)
    .replace("#include <lights_toon_pars_fragment>", direct)
    .replace("#include <normal_fragment_maps>", prints)
    .replace("#include <dithering_fragment>", finish);
}

const cache = new Map<string, MeshToonMaterial>();

// A painted prop of its own, whose colour may be changed later: one colour, hard bands (or soft), gold or chrome when it shines.
export function ownClay(
  colour: string | number,
  options: ClayOptions = {},
): MeshToonMaterial {
  const {
    prints = 0.035,
    rim = 0.22,
    shine = 0,
    soft = 0,
    ...parameters
  } = options;
  const material = new MeshToonMaterial({
    color: new Color(colour),
    ...parameters,
  });
  const finishOf = new Vector3(soft, shine, 0);
  material.onBeforeCompile = (shader) => {
    shader.uniforms["clayFinishOf"] = { value: finishOf };
    paint(shader, {
      declare: "uniform vec3 clayFinishOf;",
      prints,
      rim,
      set: "vClayFinish = clayFinishOf;",
    });
  };
  material.customProgramCacheKey = () => "ww3-clay";
  return material;
}

// The same, shared by everything painted alike (never change its colour).
export function clay(
  colour: string | number,
  options: ClayOptions = {},
): MeshToonMaterial {
  const key = `${String(colour)}|${JSON.stringify(options)}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const material = ownClay(colour, options);
  cache.set(key, material);
  return material;
}

// Gold, chrome and gems: banded, with a glint and sparkles.
export const metal = (colour: string | number): MeshToonMaterial =>
  clay(colour, { prints: 0.01, rim: 0.3, shine: 0.8 });

// Something that gives its own light (a screen, a glowing core, a laser): it blooms.
export const glow = (
  colour: string | number,
  strength = 1.6,
): MeshToonMaterial =>
  clay(colour, {
    emissive: new Color(colour),
    emissiveIntensity: strength,
    prints: 0,
    rim: 0,
  });

let pieceClay: MeshToonMaterial | null = null;

// Everything a wrestler wears and holds, merged into one mesh: colour, softness, shine and glow come from each vertex.
export function bodyClay(): MeshToonMaterial {
  if (pieceClay !== null) return pieceClay;
  const material = new MeshToonMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    paint(shader, {
      declare:
        "attribute float soft;\nattribute float metal;\nattribute float shine;",
      prints: 0.02,
      rim: 0.24,
      set: "vClayFinish = vec3(soft, metal, shine);",
    });
  };
  material.customProgramCacheKey = () => "ww3-pieces";
  pieceClay = material;
  return material;
}

// A wrestler's skin: the melted body is shared by everyone of a species, so its colours come from this wrestler's own palette, a
// colour, a softness and a shine for each region, read in the vertex shader from the two regions each vertex sits between.
export function skinClay(
  colours: readonly Color[],
  finishes: readonly (readonly [number, number])[],
): MeshToonMaterial {
  const material = new MeshToonMaterial();
  const size = String(colours.length);
  const regionColour = { value: colours.map((colour) => colour.clone()) };
  const regionFinish = {
    value: finishes.map(([soft, shine]) => new Vector3(soft, shine, 0)),
  };
  material.onBeforeCompile = (shader) => {
    shader.uniforms["regionColour"] = regionColour;
    shader.uniforms["regionFinish"] = regionFinish;
    paint(shader, {
      declare: `attribute vec2 region;\nattribute float blend;\nattribute float occlusion;\nuniform vec3 regionColour[${size}];\nuniform vec3 regionFinish[${size}];\nvarying vec3 vSkin;`,
      prints: 0.02,
      rim: 0.24,
      set: "int ra = int(region.x + 0.5);\nint rb = int(region.y + 0.5);\nvSkin = mix(regionColour[ra], regionColour[rb], blend) * occlusion;\nvClayFinish = mix(regionFinish[ra], regionFinish[rb], blend);",
    });
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "varying vec3 vClayFinish;",
        "varying vec3 vClayFinish;\nvarying vec3 vSkin;",
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb *= vSkin;",
      );
  };
  material.customProgramCacheKey = () => `ww3-skin-${size}`;
  return material;
}

// The ink line: the shape drawn again a little larger, inside out, in one dark warm brown. It is pushed a little away from the eye, so
// where the shell crosses the skin in a fold (an armpit, between the thighs) the skin still wins and the line only shows round the
// outside of a shape. On a wrestler's pieces each vertex says how much line it takes (none round a pupil, a full line round a hat).
export function ink(width: number, perVertex = false): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ color: "#2b1610", side: BackSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms["inkWidth"] = { value: width };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float inkWidth;${perVertex ? "\nattribute float inked;" : ""}`,
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 transformed = vec3(position) + normalize(normal) * inkWidth${perVertex ? " * inked" : ""};`,
      )
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nmvPosition.z -= inkWidth * 1.8;\ngl_Position = projectionMatrix * mvPosition;",
      );
  };
  material.customProgramCacheKey = () =>
    `ww3-ink-${String(width)}-${String(perVertex)}`;
  return material;
}

export const clayCacheSize = (): number => cache.size;
