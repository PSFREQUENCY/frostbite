import {
  Group,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";

import { boardLines, lit } from "./boards.ts";
import { hash } from "./hash.ts";
import { kerbs, type Kerb } from "./kerbs.ts";
import { many, type Placed } from "./kit/kit.ts";
import { matte } from "./kit/matte.ts";
import { roofAt } from "./lots.ts";
import { lamps, screens } from "./pavement.ts";
import { podiumAt } from "./podium.ts";
import { createShell } from "./shell.ts";
import { adOf } from "./signs/ads.ts";
import { neonOf } from "./signs/inks.ts";
import { posters } from "./signs/posters.ts";

// What is posted along the streets: posters in lit cases on the walls, flyers taped to the lamp posts, and a screen on a pole by every
// crossroads, one along each street, with an advertisement on both its sides.
const up = new Vector3(0, 1, 0);
const one = new Vector3(1, 1, 1);
const placed = ({ turn, x, z }: Kerb, y: number, ink: string): Placed => [
  new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromAxisAngle(up, turn),
    one,
  ),
  ink,
];
const pick = (index: number) => {
  const kind = Math.floor(hash(index, 7, 7) * 8);
  const u0 = (kind % 4) / 4;
  const v0 = kind < 4 ? 0.5 : 0;
  return [u0, v0, u0 + 0.25, v0 + 0.5] as const;
};

export function buildNotices(): Group {
  const root = new Group();
  root.name = "notices";
  const sheet = createShell();
  // A sheet facing the way of its kerb, `out` metres in front of it.
  const paste = (
    { turn, x, z }: Kerb,
    out: number,
    half: number,
    foot: number,
    tall: number,
    index: number,
  ): void => {
    const [dx, dz] = [Math.cos(turn) * half, -Math.sin(turn) * half];
    const [ox, oz] = [x + Math.sin(turn) * out, z + Math.cos(turn) * out];
    sheet.quad(
      [ox - dx, oz - dz, ox + dx, oz + dz],
      foot,
      foot + tall,
      pick(index),
    );
  };
  const cases = kerbs(13, 0.08, 5).filter(
    ({ turn, x, z }, index) =>
      hash(index, 2, 5) <= 0.5 &&
      podiumAt(x, z) === null &&
      // Only where there is a wall to hang on: a lawn has none, and a landmark's stands back from the kerb.
      roofAt(x - Math.sin(turn), z - Math.cos(turn)) !== null,
  );
  cases.forEach((kerb, index) => paste(kerb, 0.055, 0.61, 0.98, 1.84, index));
  lamps.forEach((kerb, index) => {
    if (index % 3 === 0) paste(kerb, 0.115, 0.15, 1.55, 0.45, index + 99);
  });
  const print = posters();
  const pasted = new Mesh(
    sheet.geometry(),
    print === null ? matte({ color: "#ffd166" }) : lit(print),
  );
  pasted.name = "posters";
  root.add(
    pasted,
    many(
      "posterframe",
      cases.map((kerb) => placed(kerb, 1.9, "#ffffff")),
      false,
      90,
    ),
    many(
      "totem",
      screens.map((kerb, index) =>
        placed(kerb, 0, neonOf[index % neonOf.length] ?? "#2fe0c4"),
      ),
      false,
      160,
    ),
  );
  screens.forEach(({ turn, x, z }, index) => {
    const lines = boardLines[index % boardLines.length] ?? [];
    const line = lines[(index * 3 + 1) % lines.length] ?? "GM";
    const picture = lit(adOf(line, index + 2, 640, 1.79));
    for (const back of [0, Math.PI]) {
      const face = new Mesh(new PlaneGeometry(3.52, 1.96), picture);
      face.name = "street-board";
      face.rotation.y = turn + back;
      face.position.set(
        x + Math.sin(turn + back) * 0.125,
        4.7,
        z + Math.cos(turn + back) * 0.125,
      );
      root.add(face);
    }
  });
  return root;
}
