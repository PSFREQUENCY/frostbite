import {
  Color,
  Euler,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  TorusGeometry,
  Vector3,
  type Object3D,
} from "three";

import { buildCharacter } from "./people/body/character.ts";
import { clock } from "./people/matter.ts";
import { softBox } from "./kit/matte.ts";

// Miss Mirinda, the Degen Dash's host: tall and poised, with deep brown skin, an Afro-hawk (a tall ridge of tight coils from brow to nape
// over close-cropped sides), a turquoise two-piece (a halter crop top and a long, high-waisted skirt with a high split up one side), gold
// hoops, a choker, bangles and a gold chain belt, and a gold ticket in her hand. Built on the town's jointed body, with her clothes and
// hair added to its named joints so they move with her. An original design, and a draft for the owner.
const turquoise = "#18c4b4";
const gold = "#f2c14e";
const shine = new MeshStandardMaterial({
  color: gold,
  emissive: gold,
  emissiveIntensity: 0.25,
  metalness: 0.8,
  roughness: 0.3,
});
const glow = new MeshStandardMaterial({
  color: gold,
  emissive: gold,
  emissiveIntensity: 0.9,
});

const joint = (root: Object3D, name: string): Object3D => {
  const found = root.getObjectByName(name);
  if (found === undefined) throw new Error(`no ${name} on her`);
  return found;
};
const add = (
  parent: Object3D,
  mesh: Mesh,
  at: readonly [number, number, number],
  turn: readonly [number, number, number] = [0, 0, 0],
  scale: readonly [number, number, number] = [1, 1, 1],
): Mesh => {
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  mesh.scale.set(...scale);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
};

// The Afro-hawk: hundreds of small coils packed in a tall ridge from brow to nape, densest at its outer shell so the outline reads as
// soft coils rather than a helmet, darker at the roots, over sides cropped close (the plain head's hair, in a brown near her skin). A
// fixed sequence places them, so she looks the same every time.
export const hawkCoils = 600;
export function buildHawk(radius: number): InstancedMesh {
  const coils = new InstancedMesh(
    new TorusGeometry(0.017, 0.0065, 4, 7),
    new MeshStandardMaterial({ roughness: 0.75 }),
    hawkCoils,
  );
  coils.name = "afro-hawk";
  let seed = 7;
  const next = (): number => {
    seed = (seed * 16_807) % 2_147_483_647;
    return seed / 2_147_483_647;
  };
  const matrix = new Matrix4();
  const spin = new Quaternion();
  const turn = new Euler();
  const place = new Vector3();
  const size = new Vector3();
  const root = new Color("#140c07");
  const tip = new Color("#3b2516");
  const shade = new Color();
  for (let index = 0; index < hawkCoils; index += 1) {
    // A point in the ridge (narrow, tall, long), pushed toward its shell.
    const shell = 0.62 + 0.38 * Math.cbrt(next());
    const around = next() * Math.PI * 2;
    const up = Math.acos(1 - 2 * next());
    const x = Math.sin(up) * Math.cos(around) * 0.075 * shell;
    const y = Math.abs(Math.cos(up)) * 0.18 * shell;
    const z = Math.sin(up) * Math.sin(around) * 0.21 * shell;
    place.set(x, radius * 0.66 + y, z - radius * 0.12);
    turn.set(next() * Math.PI, next() * Math.PI, next() * Math.PI);
    spin.setFromEuler(turn);
    size.setScalar(0.7 + next() * 0.7);
    matrix.compose(place, spin, size);
    coils.setMatrixAt(index, matrix);
    coils.setColorAt(index, shade.copy(root).lerp(tip, y / 0.18));
  }
  coils.castShadow = true;
  return coils;
}

export interface Host {
  // Moves her for a pace (centimetres a tick), the clock, and whether she is talking.
  pose(pace: number, seconds: number, talking: boolean): void;
  readonly root: Group;
}
// Herself: one of the city's people (`people/`), in turquoise, the hawk and hoops on her head, a gold ticket held in her hand.
export function buildZuri(): Host {
  const person = buildCharacter("ama", {
    detail: 1,
    hairAmount: 0,
    tone: { value: 1 },
    wear: { bottom: turquoise, top: turquoise },
  });
  const root = new Group();
  root.name = "zuri";
  root.add(person.root);
  const head = joint(person.root, "head");
  head.add(buildHawk(0.13));
  for (const side of [-1, 1])
    add(
      head,
      new Mesh(new TorusGeometry(0.03, 0.0035, 8, 24), shine),
      [side * 0.082, 0.01, 0],
      [0, Math.PI / 2, 0],
    );
  add(
    joint(person.root, "wristR"),
    new Mesh(softBox(0.14, 0.004, 0.07), glow),
    [0, -0.09, 0.03],
    [1.2, 0, 0],
  ).name = "gold-ticket";
  let last = 0;
  return {
    pose(pace, seconds, talking) {
      const dt = Math.min(0.1, Math.max(0, seconds - last));
      last = seconds;
      clock.value = seconds;
      person.talk(talking ? 1 : 0);
      person.update({
        dt,
        expression: talking ? "open" : "calm",
        ground: () => 0,
        lookAt: null,
        moving: null,
        pose: null,
        poseArms: false,
        speed: pace * 0.3,
        time: seconds,
        turn: 0,
      });
    },
    root,
  };
}
