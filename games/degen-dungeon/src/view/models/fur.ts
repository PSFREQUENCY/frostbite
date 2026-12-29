import {
  Color,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  type Material,
  type Object3D,
  type Texture,
} from "three";

// The realistic touch on the heroes Blender made (`art/heroes`): fur grown in shells, cloth with a sheen, and shine where there is
// shine. A material named fur_… gets copies of its mesh drawn a little further out each time, cut to strands that thin as they rise
// and lighten towards their tips (the shells ride the same skeleton, so the fur moves with the body); cloth_… becomes fabric that
// catches the light at a glancing angle; everything else reflects the city's sky, metal and horn and wet eyes most.
// How long each hero's fur is (metres) and how many shells it is drawn in; a name not here has no fur.
const lengths: Readonly<Record<string, number>> = {
  fur_chip: 0.016,
  fur_dip: 0.026,
  fur_mane_omen: 0.012,
  fur_mane_slip: 0.03,
  fur_mint: 0.02,
  fur_rally: 0.009,
  fur_slip: 0.008,
};
export const furShells = 8;
// Strands to a metre of the model.
const density = 320;

export const furLength = (name: string): number => lengths[name] ?? 0;

// One shell: the body pushed `lift` metres out along its normals after skinning, cut to strands at `layer` (0 the root, 1 the tip).
export function furShell(
  base: MeshStandardMaterial,
  layer: number,
  lift: number,
): MeshStandardMaterial {
  const shell = base.clone();
  shell.name = `${base.name}-shell`;
  shell.onBeforeCompile = (shader) => {
    shader.uniforms.uFurLayer = { value: layer };
    shader.uniforms.uFurLift = { value: lift };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uFurLift;\nvarying vec3 vFurAt;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvFurAt = position;",
      )
      .replace(
        "#include <skinning_vertex>",
        "#include <skinning_vertex>\ntransformed += normalize(objectNormal) * uFurLift;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uFurLayer;\nvarying vec3 vFurAt;",
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        vec3 strand = vFurAt * ${density.toFixed(1)};
        float seed = fract(sin(dot(floor(strand), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vec3 off = fract(strand) - 0.5;
        if (seed < uFurLayer * 0.92 || dot(off, off) > 0.25 * (1.0 - uFurLayer * 0.7)) discard;`,
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\ndiffuseColor.rgb *= mix(0.62, 1.1, uFurLayer);",
      );
  };
  shell.customProgramCacheKey = () => "degen-fur-shell";
  return shell;
}

// Fabric: the cloth's own colour, rough, with a sheen of a lighter tint at glancing angles.
export function cloth(base: MeshStandardMaterial): MeshPhysicalMaterial {
  const fabric = new MeshPhysicalMaterial({
    color: base.color,
    roughness: 0.86,
    sheen: 1,
    sheenColor: new Color(base.color).lerp(new Color("#ffffff"), 0.45),
    sheenRoughness: 0.55,
    vertexColors: base.vertexColors,
  });
  fabric.name = base.name;
  return fabric;
}

const standardOf = (material: Material): MeshStandardMaterial | null =>
  material instanceof MeshStandardMaterial ? material : null;

// Fur, cloth and shine on every mesh of a model; `sky` is what shiny things reflect (none where the page cannot paint it).
export function finishHero(
  scene: Object3D,
  sky: Texture | null,
  shells = furShells,
): void {
  const meshes: SkinnedMesh[] = [];
  scene.traverse((part) => {
    if (part instanceof SkinnedMesh) meshes.push(part);
  });
  for (const part of meshes) {
    const base = Array.isArray(part.material)
      ? null
      : standardOf(part.material);
    if (base === null) continue;
    if (base.name.startsWith("cloth_")) part.material = cloth(base);
    if (sky !== null && base.envMap === null) {
      base.envMap = sky;
      base.envMapIntensity =
        base.metalness > 0.3 ? 0.9 : base.roughness < 0.2 ? 0.6 : 0.25;
    }
    const lift = furLength(base.name);
    if (lift === 0 || part.parent === null) continue;
    for (let k = 1; k <= shells; k += 1) {
      const shell = new SkinnedMesh(
        part.geometry,
        furShell(base, k / shells, (lift * k) / shells),
      );
      shell.name = `${part.name}-fur-${String(k)}`;
      shell.position.copy(part.position);
      shell.quaternion.copy(part.quaternion);
      shell.scale.copy(part.scale);
      shell.bind(part.skeleton, part.bindMatrix);
      shell.frustumCulled = false;
      part.parent.add(shell);
    }
  }
}
