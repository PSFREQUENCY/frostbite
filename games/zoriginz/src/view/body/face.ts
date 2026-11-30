import {
  BufferGeometry,
  CapsuleGeometry,
  Color,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";

import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";
import type { Look } from "./look.ts";
import { rigid, tube, type Ring } from "./parts.ts";

const shade = (hex: string, by: number): string =>
  `#${new Color(hex).multiplyScalar(by).getHexString()}`;

// The face: eyes, irises and pupils on the eye joints, upper lids on the lid joints, lower lids and the mouth's dark inside, brows
// on the brow joints, and lips strung between the corners of the mouth and the head (upper) or the jaw (lower).
export function faceOf(frame: Frame, look: Look): BufferGeometry[] {
  const h = frame.proportions.head;
  const world = (name: string): Matrix4 =>
    frame.world[at(name)] ?? new Matrix4();
  const m = (
    x = 0,
    y = 0,
    z = 0,
    turn = new Quaternion(),
    scale = new Vector3(1, 1, 1),
  ): Matrix4 =>
    new Matrix4().compose(new Vector3(x, y, z).multiplyScalar(h), turn, scale);
  const tilt = (x: number, z = 0): Quaternion =>
    new Quaternion()
      .setFromAxisAngle(new Vector3(1, 0, 0), x)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), z));
  const lid = shade(look.skin, 0.82);
  const pieces: BufferGeometry[] = [];
  for (const s of ["L", "R"] as const) {
    const side = s === "L" ? 1 : -1;
    pieces.push(
      rigid(
        new SphereGeometry(0.0118 * h, 14, 10),
        m(),
        world(`eye${s}`),
        at(`eye${s}`),
        "#ece4d8",
        0.2,
      ),
      rigid(
        new SphereGeometry(0.0072 * h, 12, 8),
        m(0, 0, 0.0104, new Quaternion(), new Vector3(1, 1, 0.38)),
        world(`eye${s}`),
        at(`eye${s}`),
        look.eyes,
        0.15,
      ),
      rigid(
        new SphereGeometry(0.0034 * h, 8, 6),
        m(0, 0, 0.0113, new Quaternion(), new Vector3(1, 1, 0.3)),
        world(`eye${s}`),
        at(`eye${s}`),
        "#050302",
        0.1,
      ),
      rigid(
        new SphereGeometry(0.0132 * h, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        m(0, 0, 0, tilt(-0.6)),
        world(`lid${s}`),
        at(`lid${s}`),
        lid,
        0.6,
      ),
      rigid(
        new SphereGeometry(
          0.0129 * h,
          14,
          4,
          0,
          Math.PI * 2,
          Math.PI * 0.6,
          Math.PI * 0.28,
        ),
        m(),
        world(`lid${s}`),
        at("head"),
        lid,
        0.6,
      ),
      rigid(
        new CapsuleGeometry(0.0034 * h, 0.022 * h, 2, 6),
        m(0.002 * side, 0, 0.004, tilt(0.15, Math.PI / 2 - 0.12 * side)),
        world(`brow${s}`),
        at(`brow${s}`),
        look.hair === "bald" ? shade(look.skin, 0.55) : look.hairColour,
        0.85,
      ),
    );
  }
  const mouthL = frame.position[at("mouthL")] ?? new Vector3();
  const lip = (dy: number, middle: number): BufferGeometry => {
    const rings: Ring[] = [-1, -0.5, 0, 0.5, 1].map((u) => {
      const corner = u < 0 ? at("mouthR") : at("mouthL");
      const share: readonly [number, number, number, number] =
        u === 0
          ? [middle, 0, 1, 0]
          : Math.abs(u) === 1
            ? [corner, 0, 1, 0]
            : [corner, middle, 0.5, 0.5];
      return {
        at: new Vector3(
          mouthL.x * u,
          mouthL.y + (dy - 0.0012 * u * u) * h,
          mouthL.z + (0.004 - 0.006 * u * u) * h,
        ),
        rx: 0.0042 * h * (1 - 0.45 * u * u),
        rz: 0.0036 * h,
        skin: () => share,
      };
    });
    return tube(rings, look.lips, 0.45, 8);
  };
  pieces.push(
    lip(0.0026, at("head")),
    lip(-0.0042, at("jaw")),
    rigid(
      new SphereGeometry(1, 10, 6),
      new Matrix4().compose(
        new Vector3(0, mouthL.y - 0.001 * h, mouthL.z - 0.002 * h),
        new Quaternion(),
        new Vector3(0.017, 0.0045, 0.006).multiplyScalar(h),
      ),
      new Matrix4(),
      at("jaw"),
      "#2a1410",
      0.6,
    ),
  );
  return pieces;
}
