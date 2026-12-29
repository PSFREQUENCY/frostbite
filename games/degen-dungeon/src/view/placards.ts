import { Group, InstancedMesh, Matrix4, PlaneGeometry, Vector3 } from "three";

import type { Gathered } from "./crowd-people.ts";
import { hash } from "./hash.ts";
import { whole } from "./kit/kit.ts";
import { kitMaterial } from "./kit/material.ts";
import { matte } from "./kit/matte.ts";
import { pictureOf } from "./signs/pen.ts";
import { words } from "./signs/print.ts";

// What a loud crowd holds up: sheets of card on staves, written on in marker by whoever holds them, no two next to each other the same,
// in both their hands and going up and down with them. Two in three have one; a champion's parade has cheers on theirs.
export interface Placards {
  // The one in the hands of whoever was just added to a crowd, facing `way`. `down`: how far it has come down with them as they fall (0 up in
  // their hands, 1 flat on the ground); `low`: hanging from one hand, for they are listening.
  put(
    index: number,
    holder: Pick<Gathered, "hand">,
    way: number,
    down: number,
    low?: boolean,
  ): void;
  readonly root: Group;
  settle(): void;
  show(loud: boolean, cheering: boolean): void;
}
export const holdsSign = (index: number): boolean => index % 3 !== 2;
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
const lower = new Vector3();
const high = new Vector3();
const across = new Vector3();
const along = new Vector3();
const out = new Vector3();
const upward = new Vector3(0, 1, 0);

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
    put(index, holder, way, down, low = false) {
      if (!holdsSign(index)) return;
      const kind = Math.floor(hash(index, 4, 11) * kinds);
      const slot = used[kind] ?? 0;
      if (slot >= each) return;
      holder.hand("R", high);
      out.set(Math.sin(way), 0, Math.cos(way));
      // Along the stave: from the lower hand through the upper, straight up from the one that has it, or going over with whoever falls.
      if (low || down > 0) along.copy(upward).lerp(out, down * 0.98);
      else
        along
          .subVectors(high, holder.hand("L", lower))
          .normalize()
          .lerp(upward, 0.35);
      along.normalize();
      across.crossVectors(along, out).normalize();
      if (across.lengthSq() < 0.5) across.set(Math.cos(way), 0, -Math.sin(way));
      out.crossVectors(across, along);
      matrix
        .makeBasis(across, along, out)
        .setPosition(high.addScaledVector(along, low ? 0.02 : 0.12));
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
