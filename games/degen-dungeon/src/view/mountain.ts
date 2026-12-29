import {
  BufferAttribute,
  Color,
  Group,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";

import { earthen } from "./ground/earth.ts";
import { hash } from "./hash.ts";
import { many, type Placed } from "./kit/kit.ts";
import {
  az,
  cz,
  foot,
  hillAt,
  landAt,
  pad,
  smooth,
  tallest,
  terrace,
} from "./hill.ts";
import { buildTrail, nearTrail } from "./trail.ts";
import { buildSign } from "./wagmi.ts";

// Mount WAGMI as it looks: the hill (`hill.ts`) rising out of the sea east of The Old Floe, sand at the shore, grass and scrub up the
// slopes, dry earth near the top and rock where it is steep; the trail up it (`trail.ts`); and on the terrace at the ridge, the WAGMI
// sign (`wagmi.ts`).
const sand = new Color("#d8c79a");
const grass = new Color("#6f8f4e");
const scrub = new Color("#8b8a52");
const dry = new Color("#a58f5f");
const rock = new Color("#7d7266");
const earth = new Color("#b89a6a");
function ground(): Mesh {
  const geometry = new PlaneGeometry(154, 136, 154, 136);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(437, 0, 60);
  const points = geometry.getAttribute("position");
  const colours = new Float32Array(points.count * 3);
  const colour = new Color();
  for (let index = 0; index < points.count; index += 1) {
    const x = points.getX(index);
    const z = points.getZ(index);
    const y = landAt(x, z);
    points.setY(index, y);
    const slope = Math.hypot(landAt(x + 1, z) - y, landAt(x, z + 1) - y);
    const high = y / tallest;
    colour
      .copy(grass)
      .lerp(scrub, smooth(high * 2))
      .lerp(dry, smooth(high * 2 - 1));
    if (y < 1.2) colour.copy(sand);
    colour.lerp(rock, smooth((slope - 0.55) * 3));
    if (Math.abs(y - terrace) < 0.05) colour.copy(earth);
    colour.offsetHSL(0, 0, (hash(index, 3, 8) - 0.5) * 0.06);
    colours.set([colour.r, colour.g, colour.b], index * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, earthen("hill"));
  mesh.name = "mountain";
  mesh.receiveShadow = true;
  return mesh;
}

const matrix = new Matrix4();
const spin = new Quaternion();
const place = new Vector3();
const scale = new Vector3();
const up = new Vector3(0, 1, 0);
// Scrub and boulders on the slopes, kept off the trail and the terrace.
function scrubland(): Group {
  const root = new Group();
  const bushes: Placed[] = [];
  const stones: [Placed[], Placed[]] = [[], []];
  const blades: Placed[] = [];
  for (let index = 0; index < 2_600; index += 1) {
    const x = foot + 2 + hash(index, 1, 3) * 148;
    const z = cz - az + hash(index, 2, 5) * az * 2;
    const y = hillAt(x, z);
    const inPad = x > pad.x0 - 2 && z > pad.z0 - 2 && z < pad.z1 + 2;
    if (y < 1.4 || inPad || nearTrail(x, z, index % 4 === 0 ? 3 : 1.6))
      continue;
    const size = 0.6 + hash(index, 7, 2) * 1.1;
    spin.setFromAxisAngle(up, hash(index, 4, 4) * 6.3);
    const stand = (big: number, sunk: number): Placed => [
      matrix
        .clone()
        .compose(place.set(x, y - sunk, z), spin, scale.setScalar(big)),
      "#ffffff",
    ];
    if (index % 23 === 0)
      stones[index % 2 === 0 ? 0 : 1].push(stand(size, 0.05));
    else if (index % 4 === 0) bushes.push(stand(size, 0.06));
    else blades.push(stand(1.3 + size, 0.02));
  }
  root.add(
    many("shrub", bushes, false, 95),
    many("rock-a", stones[0], false, 170),
    many("rock-b", stones[1], false, 170),
    many("tuft", blades, false, 42),
  );
  return root;
}

export interface Mountain {
  readonly root: Group;
}

export function buildMountain(): Mountain {
  const root = new Group();
  root.name = "mount-wagmi";
  root.add(ground(), buildTrail(), scrubland(), buildSign(terrace).root);
  return { root };
}
