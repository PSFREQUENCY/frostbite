import {
  BackSide,
  type BufferGeometry,
  Color,
  DataTexture,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  type MeshToonMaterialParameters,
  NearestFilter,
  RedFormat,
  type Skeleton,
  SkinnedMesh,
} from "three";

// The storybook look the people share with Peaceful Savage's family: light falls in a few painted bands rather than a smooth gradient,
// a warm gold rim catches every edge turned from the eye, and a soft brown ink line runs round each shape.

// Four painted bands: deep shade, shade, light, full light. A face takes four lighter bands blended into each other, as an oil painter
// models a face in warm half-tones, so a cheek or a jaw turns softly rather than in steps.
const ramps = new Map<boolean, DataTexture>();
export function ramp(soft = false): DataTexture {
  const kept = ramps.get(soft);
  if (kept !== undefined) return kept;
  const bands = new DataTexture(
    new Uint8Array(soft ? [136, 184, 228, 255] : [92, 150, 214, 255]),
    4,
    1,
    RedFormat,
  );
  bands.minFilter = soft ? LinearFilter : NearestFilter;
  bands.magFilter = soft ? LinearFilter : NearestFilter;
  bands.generateMipmaps = false;
  bands.needsUpdate = true;
  ramps.set(soft, bands);
  return bands;
}

export interface ToonOptions extends MeshToonMaterialParameters {
  // How strongly the gold rim shows (0 for none).
  readonly rim?: number;
  // How strongly skin catches the key light where it faces it (the forehead, the bridge of the nose, the cheekbones), as a painter
  // lifts the high planes of a face; most on the deepest skin, which would otherwise lose its form in shadow.
  readonly sheen?: number;
  // Shading blended softly between the bands (for faces).
  readonly soft?: boolean;
}

export function toon(options: ToonOptions): MeshToonMaterial {
  const { rim = 0.22, sheen = 0, soft = false, ...parameters } = options;
  const material = new MeshToonMaterial({
    gradientMap: ramp(soft),
    ...parameters,
  });
  const rimColour = new Color("#ffc66b").multiplyScalar(rim);
  material.onBeforeCompile = (shader) => {
    shader.uniforms.toonRim = { value: rimColour };
    shader.uniforms.toonSheen = { value: sheen };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 toonRim;\nuniform float toonSheen;",
      )
      .replace(
        "#include <dithering_fragment>",
        `float toonEdge = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0);
  gl_FragColor.rgb += toonRim * smoothstep(0.62, 0.78, toonEdge);
  vec3 toonKey = normalize(normalize(vec3(-0.35, 0.6, 0.72)) + geometryViewDir);
  float toonHigh = smoothstep(0.78, 0.98, dot(normal, toonKey));
  gl_FragColor.rgb += (gl_FragColor.rgb * 0.9 + vec3(0.045, 0.03, 0.02)) * toonSheen * toonHigh;
  #include <dithering_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "zoriginz-toon";
  return material;
}

// The ink line: the shape drawn again a little larger, inside out, in one dark colour (the back faces of a slightly fattened shell).
const inks = new Map<string, MeshBasicMaterial>();
export function inkMaterial(
  width: number,
  colour = "#2b1610",
): MeshBasicMaterial {
  const key = `${String(width)}:${colour}`;
  const kept = inks.get(key);
  if (kept !== undefined) return kept;
  const material = new MeshBasicMaterial({ color: colour, side: BackSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.inkWidth = { value: width };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float inkWidth;",
      )
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = vec3(position) + normalize(normal) * inkWidth;",
      );
  };
  material.customProgramCacheKey = () => `zoriginz-ink-${String(width)}`;
  inks.set(key, material);
  return material;
}

// An ink line for a skinned shape: the same skin, bound to the same bones.
export function inkedSkin(
  geometry: BufferGeometry,
  skeleton: Skeleton,
  width: number,
): SkinnedMesh {
  const line = new SkinnedMesh(geometry, inkMaterial(width));
  line.bind(skeleton, new Matrix4());
  line.frustumCulled = false;
  return line;
}

// An ink line for a rigid shape, carried as its child.
export function inked(mesh: Mesh, width: number): Mesh {
  const line = new Mesh(mesh.geometry, inkMaterial(width));
  mesh.add(line);
  return line;
}
