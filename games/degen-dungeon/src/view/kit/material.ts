import { MeshStandardMaterial } from "three";

import { skins } from "../glass.ts";
import { weaveCode } from "./weave.ts";

// One material draws every modelled thing (`shape.ts`): each corner brings its own colour, roughness, metal, light and weave, the thing's
// paint goes only on what takes paint (an instance's colour, or the material's own for a single one), and wheels turn as far as the thing
// has gone along the way it faces, with nothing for the page to do.
const spin = `
#include <begin_vertex>
if (axle.z > 0.0) {
#ifdef USE_INSTANCING
  float gone = dot(instanceMatrix[3].xyz, instanceMatrix[2].xyz) + uRoll;
#else
  float gone = uRoll;
#endif
  float angle = gone / axle.z;
  float c = cos(angle); float s = sin(angle);
  vec2 off = transformed.yz - axle.xy;
  transformed.yz = axle.xy + vec2(off.x * c - off.y * s, off.x * s + off.y * c);
}`;
const paintIn = `
vPaint = vec3(1.0);
#ifdef USE_INSTANCING_COLOR
vPaint = instanceColor.rgb;
#endif
vColor = vec4(color, 1.0);
vFinish = finish;
vExtra = extra;
vAt = position;
vWay = normal;
`;
const varyings =
  "varying vec3 vPaint; varying vec4 vFinish; varying vec2 vExtra; varying vec3 vAt; varying vec3 vWay;\n";
const colourIn = `
vec2 kitAt = kitFlat(vAt, vWay);
vec3 kitCloth = kitWeave(vExtra.y, kitAt);
float kitNear = 1.0 - smoothstep(0.25, 0.8, length(fwidth(kitAt)) / kitCloth.z);
vec3 kitColour = mix(vColor.rgb, vColor.rgb * vPaint * diffuse, vFinish.z);
kitColour *= 1.0 + kitCloth.y * mix(0.35, 1.0, kitNear);
diffuseColor.rgb = kitColour * mix(0.62, 1.0, vExtra.x);
`;

export interface KitLook {
  readonly glass?: boolean;
  // How much of what is behind it glass keeps back (0 to 1).
  readonly tint?: number;
}
export type KitMaterial = MeshStandardMaterial & {
  // How far a single thing has rolled (metres), for its wheels.
  readonly userData: { roll: { value: number } };
};

export function kitMaterial(look: KitLook = {}): KitMaterial {
  const roll = { value: 0 };
  const glass = look.glass === true;
  const material = Object.assign(
    new MeshStandardMaterial({
      color: "#ffffff",
      depthWrite: !glass,
      envMap: skins().sky,
      envMapIntensity: 1,
      opacity: glass ? (look.tint ?? 0.34) : 1,
      transparent: glass,
      vertexColors: true,
    }),
    { userData: { roll } },
  );
  material.name = glass ? "kit-glass" : "kit";
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRoll = roll;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nattribute vec4 finish; attribute vec2 extra; attribute vec3 axle; uniform float uRoll;\n${varyings}`,
      )
      .replace("#include <color_vertex>", paintIn)
      .replace("#include <begin_vertex>", spin);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\n${varyings}${weaveCode}`,
      )
      .replace("#include <color_fragment>", colourIn)
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = clamp(vFinish.x - kitCloth.y * 0.3 * kitNear, 0.03, 1.0);",
      )
      .replace(
        "#include <metalnessmap_fragment>",
        "float metalnessFactor = vFinish.y;",
      )
      .replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\nif (vExtra.y > 0.5 && kitNear > 0.01) normal = kitBump(-vViewPosition, normal, kitCloth.x * kitNear, faceDirection);",
      )
      .replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance += kitColour * vFinish.w;",
      )
      .replace(
        "#include <aomap_fragment>",
        "reflectedLight.indirectDiffuse *= vExtra.x;\nreflectedLight.indirectSpecular *= mix(0.35, 1.0, vExtra.x);",
      );
  };
  material.customProgramCacheKey = () => (glass ? "kit-glass" : "kit");
  return material;
}
