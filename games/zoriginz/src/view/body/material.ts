import { MeshStandardMaterial } from "three";

// One material draws every body and every piece a person wears: it reads each vertex's colour and roughness and adds a soft warm rim,
// so people stand out from the land.
export const bodyMaterial = new MeshStandardMaterial({
  metalness: 0,
  roughness: 1,
  vertexColors: true,
});
bodyMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace(
      "#include <common>",
      "#include <common>\nattribute float rough;\nvarying float vRough;",
    )
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvRough = rough;",
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vRough;")
    .replace(
      "#include <roughnessmap_fragment>",
      "#include <roughnessmap_fragment>\nroughnessFactor *= vRough;",
    )
    .replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.82, 0.66) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * 0.16 * diffuseColor.rgb;",
    );
};
