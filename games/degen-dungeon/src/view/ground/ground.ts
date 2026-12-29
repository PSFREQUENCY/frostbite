import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from "three";

import { island } from "../../rules/constants.ts";
import { skins } from "../glass.ts";
import { kerbDrop, slabs } from "./layout.ts";
import { placeOut, scanCode, scanOf } from "./scan.ts";

// The streets underfoot: scanned asphalt, patched, stained and never twice the same, with its lines worn by tyres; and round every lot a
// pavement of concrete slabs, dirty along the walls and the gutter, behind a granite kerb a step above the road.
const varyings =
  "#include <common>\nvarying vec3 vScan;\nvarying vec3 vScanWay;";
const uniforms =
  "#include <common>\nuniform sampler2D uLook;\nuniform sampler2D uRelief;";

const road = `
vec2 at = vScan.xz;
// Laid over itself at two sizes and turned, so no crack comes round again and again.
vec2 one = at / 4.0;
vec2 two = vec2(at.y, -at.x) / 6.7 + 0.37;
float swap = smoothstep(0.35, 0.65, scanNoise(at * 0.11));
vec3 roadRelief = mix(texture2D(uRelief, one).rgb, texture2D(uRelief, two).rgb, swap);
vec3 tar = mix(texture2D(uLook, one).rgb, texture2D(uLook, two).rgb, swap);
float large = scanNoise(at * 0.05) * 0.6 + scanNoise(at * 0.23) * 0.4;
tar *= 0.62 + 0.36 * large;
// Patches where the road was opened, with a tar seam round each.
vec2 cell = floor(at / vec2(9.0, 7.0));
vec2 in_ = fract(at / vec2(9.0, 7.0));
float roll = scanHash(cell + 3.0);
vec2 lo = vec2(0.12 + 0.3 * scanHash(cell), 0.2 + 0.3 * scanHash(cell + 9.0));
vec2 hi = lo + vec2(0.2 + 0.25 * roll, 0.18 + 0.22 * scanHash(cell + 5.0));
vec2 edge = min(in_ - lo, hi - in_) * vec2(9.0, 7.0);
float inPatch = step(0.86, roll) * smoothstep(0.0, 0.02, min(edge.x, edge.y));
float seam = step(0.86, roll) * smoothstep(0.07, 0.03, abs(min(edge.x, edge.y)));
tar = mix(tar, tar * 0.72, inPatch);
tar = mix(tar, vec3(0.012), seam * 0.8);
// Oil where cars stand, and tracks where they roll.
vec2 q = mod(at, 120.0);
float stain = smoothstep(0.7, 0.86, scanNoise(at * 0.9)) * smoothstep(0.45, 0.7, scanNoise(at * 0.17 + 4.0));
tar *= 1.0 - 0.45 * stain;
bool alongX = q.y > 53.0 && q.y < 67.0;
bool alongZ = q.x > 53.0 && q.x < 67.0;
bool cross_ = alongX && alongZ;
// The lines: which street this is, how far across it and along it.
float across = alongX ? q.y - 60.0 : alongZ ? q.x - 60.0 : 99.0;
float along = alongX ? q.x : q.y;
float line = 0.0;
float yellow = 0.0;
if (!cross_ && abs(across) < 7.0) {
  float dash = step(fract(along / 6.0), 0.5);
  float clear_ = step(52.0, abs(along - 60.0) + 40.0) ;
  yellow = clear_ * dash * smoothstep(0.09, 0.07, abs(across));
  float bay = smoothstep(0.07, 0.05, abs(abs(across) - 4.75));
  line = max(line, clear_ * bay);
  for (int k = 0; k < 4; k += 1) {
    float from_ = k == 0 ? 8.5 : k == 1 ? 47.4 : k == 2 ? 69.6 : 108.5;
    float zebra = step(from_, along) * step(along, from_ + 3.0) * step(abs(across), 6.6) * step(fract(across), 0.52);
    line = max(line, zebra);
    if (along > from_ - 1.6 && along < from_ + 4.6) yellow = 0.0;
    float stop_ = k == 1 ? from_ - 1.3 : k == 2 ? from_ + 4.3 : -9.0;
    float mine = k == 1 ? step(0.0, alongX ? across : -across) : step(0.0, alongX ? -across : across);
    line = max(line, step(abs(along - stop_), 0.2) * mine * step(abs(across), 4.6));
  }
}
// The avenues between the boroughs.
if (!alongX && !alongZ) {
  vec2 a = vec2(min(q.x, 120.0 - q.x), min(q.y, 120.0 - q.y));
  float way = a.x < 5.0 && a.y >= 5.0 ? a.x : a.y < 5.0 && a.x >= 5.0 ? a.y : 9.0;
  float run = a.x < 5.0 ? q.y : q.x;
  yellow = max(yellow, smoothstep(0.05, 0.03, abs(way - 0.14)));
  line = max(line, smoothstep(0.07, 0.05, abs(way - 4.4)) * step(fract(run / 4.0), 0.9));
}
float worn = smoothstep(0.18, 0.5, scanNoise(at * 5.0) * 0.55 + scanNoise(at * 1.1) * 0.6);
worn *= smoothstep(0.2, 0.5, roadRelief.b + 0.1);
float paint = max(line, yellow) * worn * 0.92;
vec3 ink = yellow > line ? vec3(0.62, 0.40, 0.06) : vec3(0.62, 0.62, 0.58);
diffuseColor.rgb = mix(tar, ink * (0.75 + 0.3 * large), paint);
float roadRough = mix(clamp(roadRelief.b * 1.05, 0.3, 1.0), 0.55, paint);
roadRough = mix(roadRough, 0.35, stain * 0.7);
`;

export function buildRoads(): Mesh {
  const size = island / 100;
  const { look, relief } = scanOf("asphalt");
  const material = new MeshStandardMaterial({
    color: look === null ? "#3a3d43" : "#ffffff",
    envMap: skins().sky,
    envMapIntensity: 0.35,
    roughness: 0.9,
  });
  if (look !== null && relief !== null) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uLook = { value: look };
      shader.uniforms.uRelief = { value: relief };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", varyings)
        .replace("#include <project_vertex>", placeOut);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `${uniforms}\n${scanCode}`)
        .replace("#include <map_fragment>", road)
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor = roadRough;",
        )
        .replace(
          "#include <normal_fragment_maps>",
          "normal = scanTurn(roadRelief, vec3(0.0, 1.0, 0.0), vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), 1.1);",
        );
    };
    material.customProgramCacheKey = () => "roads";
  }
  const mesh = new Mesh(new PlaneGeometry(size, size), material);
  mesh.name = "ground";
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(size / 2, -kerbDrop, size / 2);
  mesh.receiveShadow = true;
  return mesh;
}

// One pavement, a metre across, to be stretched over a lot: its flat top and, round it, a kerb with a rounded edge down to the road. How
// far a point is out from the kerb's line and down is kept apart, so stretching the slab never stretches the kerb.
function slabShape(): BufferGeometry {
  const profile = [
    [-0.24, 0, 0, 1],
    [-0.045, 0, 0, 1],
    [-0.012, -0.012, 0.7, 0.7],
    [0, -0.045, 1, 0.1],
    [0.012, -kerbDrop - 0.02, 1, 0],
  ] as const;
  const position: number[] = [];
  const normal: number[] = [];
  const kerb: number[] = [];
  const index: number[] = [];
  const sides = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ] as const;
  for (const [nx, nz] of sides) {
    const first = position.length / 3;
    for (const end of [-0.5, 0.5])
      for (const [out, down, outward, upward] of profile) {
        position.push(nx * 0.5 - nz * end, down, nz * 0.5 + nx * end);
        // At a corner both sides run out to the same place.
        const turn = end * 2;
        kerb.push(nx * out - nz * turn * out, nz * out + nx * turn * out);
        normal.push(nx * outward, upward, nz * outward);
      }
    const row = profile.length;
    for (let k = 0; k + 1 < row; k += 1) {
      const [a, b] = [first + k, first + k + row];
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  }
  const top = position.length / 3;
  for (const [x, z] of [
    [-0.5, -0.5],
    [0.5, -0.5],
    [0.5, 0.5],
    [-0.5, 0.5],
  ] as const) {
    position.push(x, 0, z);
    kerb.push(-0.24 * Math.sign(x), -0.24 * Math.sign(z));
    normal.push(0, 1, 0);
  }
  index.push(top, top + 2, top + 1, top, top + 3, top + 2);
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(position, 3));
  shape.setAttribute("normal", new Float32BufferAttribute(normal, 3));
  shape.setAttribute("kerb", new Float32BufferAttribute(kerb, 2));
  shape.setIndex(index);
  return shape;
}

const paving = `
vec2 at = vScan.xz;
vec2 q = mod(at, 120.0);
// How far in from the kerb: the lots run from 8 to 50 and from 70 to 112.
vec2 lot = vec2(q.x < 60.0 ? min(q.x - 5.0, 53.0 - q.x) : min(q.x - 67.0, 115.0 - q.x), q.y < 60.0 ? min(q.y - 5.0, 53.0 - q.y) : min(q.y - 67.0, 115.0 - q.y));
float in_ = min(lot.x, lot.y);
bool stone = in_ < 0.235;
vec2 uv_ = at / 2.6;
vec3 paveRelief = texture2D(uRelief, uv_).rgb;
vec3 pave = texture2D(uLook, uv_).rgb;
float grey = dot(pave, vec3(0.3, 0.59, 0.11));
pave = mix(pave, vec3(grey), 0.55) * vec3(1.42, 1.43, 1.45);
// Each slab its own shade, big joints every so often, and dirt.
vec2 slab = floor(at / vec2(0.867, 0.433));
pave *= 0.9 + 0.2 * scanHash(slab);
float large = scanNoise(at * 0.13) * 0.55 + scanNoise(at * 0.9) * 0.45;
pave *= 0.74 + 0.4 * large;
float gum = smoothstep(0.045, 0.03, length(fract(at * 1.7) - 0.5 - 0.3 * vec2(scanHash(floor(at * 1.7)) - 0.5, scanHash(floor(at * 1.7) + 7.0) - 0.5))) * step(0.8, scanHash(floor(at * 1.7) + 2.0));
pave *= 1.0 - 0.45 * gum;
float wall = smoothstep(2.1, 3.05, in_);
pave *= 1.0 - 0.38 * wall;
float paveRough = clamp(paveRelief.b * 1.05, 0.4, 1.0);
float deep = 1.0;
if (stone) {
  float run = lot.x < lot.y ? at.y : at.x;
  float piece = floor(run / 1.2);
  float joint = smoothstep(0.012, 0.006, abs(fract(run / 1.2 + 0.5) - 0.5) * 1.2);
  float speck = scanNoise(at * 90.0 + vScan.y * 60.0);
  pave = vec3(0.36, 0.355, 0.35) * (0.78 + 0.4 * speck) * (0.86 + 0.24 * scanHash(vec2(piece, 3.0)));
  pave *= 1.0 - 0.6 * joint;
  pave *= 0.55 + 0.45 * smoothstep(-0.14, -0.01, vScan.y);
  paveRough = 0.75;
  deep = 0.0;
} else pave *= mix(0.55, 1.0, smoothstep(0.235, 0.26, in_));
diffuseColor.rgb = pave;
`;

export function buildPavements(): Group {
  const { look, relief } = scanOf("concrete");
  const material = new MeshStandardMaterial({
    color: look === null ? "#a3a29c" : "#ffffff",
    envMap: skins().sky,
    envMapIntensity: 0.35,
    roughness: 0.9,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `${varyings}\nattribute vec2 kerb;`)
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ntransformed.xz += kerb / vec2(instanceMatrix[0].x, instanceMatrix[2].z);",
      )
      .replace("#include <project_vertex>", placeOut);
    if (look === null || relief === null) return;
    shader.uniforms.uLook = { value: look };
    shader.uniforms.uRelief = { value: relief };
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `${uniforms}\n${scanCode}`)
      .replace("#include <map_fragment>", paving)
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = paveRough;",
      )
      .replace(
        "#include <normal_fragment_maps>",
        "if (deep > 0.5) normal = scanTurn(paveRelief, normalize(vScanWay), vec3(1.0, 0.0, 0.0), vec3(0.0, 0.0, 1.0), 0.8);",
      );
  };
  material.customProgramCacheKey = () => "pavements";
  const mesh = new InstancedMesh(slabShape(), material, slabs.length);
  mesh.name = "pavements";
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  slabs.forEach(([x, z, size], index) =>
    mesh.setMatrixAt(
      index,
      new Matrix4().makeScale(size, 1, size).setPosition(x, 0, z),
    ),
  );
  const root = new Group();
  root.name = "pavement";
  root.add(mesh);
  return root;
}
