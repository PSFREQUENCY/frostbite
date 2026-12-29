import {
  Group,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";

import { hash } from "./hash.ts";
import { whole } from "./kit/kit.ts";
import { kitMaterial } from "./kit/material.ts";
import { matte } from "./kit/matte.ts";
import { pictureOf } from "./signs/pen.ts";
import { words } from "./signs/print.ts";

// What a loud crowd holds up: sheets of card on staves, written on in marker by whoever holds them, no two next to each other the same,
// swaying as they shout. Two in three have one; a champion's parade has cheers on theirs.
export interface Placards {
  // The one held by somebody standing at `at`, facing `way`; `tip` if they were knocked over, by `lean`.
  put(
    index: number,
    at: { readonly lift: number; readonly x: number; readonly z: number },
    tip: Quaternion | null,
    lean: number,
    way: number,
    seconds: number,
  ): void;
  readonly root: Group;
  settle(): void;
  show(loud: boolean, cheering: boolean): void;
}
const sayings = [
  [
    ["FREE FROST", "#c22a22"],
    ["LET HIM SPEAK", "#17171a"],
    ["GM, FROST!", "#1d4f9c"],
    ["WE STILL MINE", "#17171a"],
    ["OPEN THE DEX", "#c22a22"],
    ["NO MORE RUGS", "#1f6b3a"],
  ],
  [
    ["CHAMPION!", "#c22a22"],
    ["GO GO GO", "#1d4f9c"],
    ["NINE FOR NINE", "#17171a"],
    ["GM, CHAMP", "#1f6b3a"],
    ["WAGMI", "#c22a22"],
    ["DASH DAY", "#1d4f9c"],
  ],
] as const;
const each = 32;
const kinds = 6;

// The marker on the card, on a sheet of its own just over it: the words, big, underlined or not, on a colour of card.
const cards = [
  "#efe6cf",
  "#d9c49a",
  "#f4f1ea",
  "#f0dd8a",
  "#e9d5c5",
  "#d8e4e6",
];
const sheet = (kind: number, [text, ink]: readonly [string, string]) =>
  matte({
    map: pictureOf(384, 230, (pen, w, h) => {
      pen.fillStyle = cards[kind] ?? "#efe6cf";
      pen.fillRect(0, 0, w, h);
      // The flutes of the card under its paper.
      pen.fillStyle = "rgba(90,60,20,0.05)";
      for (let x = 0; x < w; x += 7) pen.fillRect(x, 0, 3, h);
      pen.translate(w / 2, h / 2);
      pen.rotate((hash(kind, 3, 5) - 0.5) * 0.09);
      words(
        pen,
        text,
        "Permanent Marker",
        ink,
        0,
        -h * 0.03,
        w * 0.88,
        h * 0.78,
        2,
      );
      pen.strokeStyle = ink;
      pen.lineWidth = 7;
      pen.lineCap = "round";
      if (kind % 2 === 0) {
        pen.beginPath();
        pen.moveTo(-w * 0.34, h * 0.4);
        pen.quadraticCurveTo(0, h * 0.35, w * 0.36, h * 0.41);
        pen.stroke();
      }
    }),
  });

const matrix = new Matrix4();
const turn = new Quaternion();
const sway = new Quaternion();
const forward = new Vector3(0, 0, 1);
const up = new Vector3(0, 1, 0);
const at3 = new Vector3();
const one = new Vector3(1, 1, 1);

export function buildPlacards(): Placards {
  const root = new Group();
  root.name = "crowd-signs";
  const face = new PlaneGeometry(1, 0.6, 10, 1);
  const flat = face.getAttribute("position");
  for (let k = 0; k < flat.count; k += 1) {
    const x = flat.getX(k);
    flat.setXYZ(k, x, flat.getY(k) + 0.6, 0.034 - 0.12 * x * x);
  }
  face.computeVertexNormals();
  const looks = sayings.map((set) => set.map((one, kind) => sheet(kind, one)));
  const staves = new InstancedMesh(
    whole("placard"),
    kitMaterial(),
    each * kinds,
  );
  const faces = Array.from({ length: kinds }, (_, kind) => {
    const mesh = new InstancedMesh(face, looks[0]?.[kind], each);
    mesh.frustumCulled = false;
    return mesh;
  });
  staves.frustumCulled = false;
  root.add(staves, ...faces);
  const used = new Array<number>(kinds).fill(0);
  let held = 0;
  return {
    put(index, at, tip, lean, way, seconds) {
      if (index % 3 === 2) return;
      const kind = Math.floor(hash(index, 4, 11) * kinds);
      const slot = used[kind] ?? 0;
      if (slot >= each) return;
      const beat = Math.sin(seconds * 6.3 + index * 1.3);
      turn
        .setFromAxisAngle(up, way)
        .multiply(sway.setFromAxisAngle(forward, beat * 0.09));
      // Up in their right hand, a little before them.
      at3
        .set(-0.24, 1.66 + 0.05 * beat + hash(index, 9, 4) * 0.2, 0.2)
        .applyAxisAngle(up, way);
      if (tip !== null) {
        turn.premultiply(tip);
        at3.applyQuaternion(tip).multiplyScalar(1 - lean * 0.1);
      }
      at3.add(sum.set(at.x, at.lift, at.z));
      matrix.compose(at3, turn, one);
      faces[kind]?.setMatrixAt(slot, matrix);
      staves.setMatrixAt(held, matrix);
      used[kind] = slot + 1;
      held += 1;
    },
    root,
    settle() {
      faces.forEach((mesh, kind) => {
        mesh.count = used[kind] ?? 0;
        mesh.instanceMatrix.needsUpdate = true;
      });
      staves.count = held;
      staves.instanceMatrix.needsUpdate = true;
      used.fill(0);
      held = 0;
    },
    show(loud, cheering) {
      root.visible = loud;
      faces.forEach((mesh, kind) => {
        const look = looks[cheering ? 1 : 0]?.[kind];
        if (look !== undefined) mesh.material = look;
      });
    },
  };
}
const sum = new Vector3();
