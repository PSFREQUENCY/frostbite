import {
  BufferGeometry,
  CapsuleGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";

import type { Look, Species } from "../../roster/looks.ts";
import { box, ball, pill, tube as cylinder } from "../shapes.ts";
import type { HeadPlan } from "./heads.ts";
import { at } from "./joints.ts";
import { skullSpace, type Kit } from "./kit.ts";
import type { Dress } from "./palette.ts";
import { rigid, tube, type Paint, type Ring } from "./parts.ts";
import { shade } from "./palette.ts";

// The face: big toon eyes (whites, irises and pupils on the eye joints, so they turn), upper lids on the lid joints that blink, lower
// lids, brows on the brow joints, a person's lips strung between the corners of the mouth and the head (upper) or the jaw (lower), and
// a beard or moustache. Robots, blocks and pixel heads have hard heads of their own, with eyes that glow.

const irises: Readonly<Partial<Record<Species, string>>> = {
  bird: "#f2a33a",
  cat: "#d9b84a",
  dragon: "#e6c15a",
  fox: "#d98a2a",
  frog: "#c8a040",
};
const slits = new Set<Species>(["cat", "dragon", "fox"]);

function eyesOn(kit: Kit, plan: HeadPlan, look: Look, dress: Dress): void {
  const h = kit.frame.proportions.head;
  const { brows, dark, shift, size } = plan.eyes;
  const r = 0.0118 * h * size;
  const robot = look.species === "robot";
  const white: Paint = dark
    ? {
        colour: robot ? dress.accent : "#15111c",
        ink: 0.3,
        shine: robot ? 1.6 : 0,
      }
    : { colour: "#f4efe6", ink: 0.3 };
  for (const s of ["L", "R"] as const) {
    const side = s === "L" ? 1 : -1;
    const offset = new Vector3(
      shift[0] * side,
      shift[1],
      shift[2],
    ).multiplyScalar(h);
    const m = (
      z: number,
      scale: readonly [number, number, number],
      turn = new Quaternion(),
    ): Matrix4 =>
      new Matrix4().compose(
        offset.clone().add(new Vector3(0, 0, z)),
        turn,
        new Vector3(...scale),
      );
    const world = (name: string): Matrix4 =>
      kit.frame.world[at(name)] ?? new Matrix4();
    const eye = at(`eye${s}`);
    kit.pieces.push(
      rigid(
        new SphereGeometry(r, 16, 12),
        m(0, [1, 1, 1]),
        world(`eye${s}`),
        eye,
        white,
      ),
    );
    if (!dark) {
      const iris = irises[look.species] ?? "#3b2416";
      kit.pieces.push(
        rigid(
          new SphereGeometry(r * 0.62, 14, 10),
          m(r * 0.88, [1, 1, 0.38]),
          world(`eye${s}`),
          eye,
          { colour: iris, ink: 0 },
        ),
        rigid(
          new SphereGeometry(r * 0.3, 10, 8),
          m(r * 0.96, slits.has(look.species) ? [0.45, 1.6, 0.3] : [1, 1, 0.3]),
          world(`eye${s}`),
          eye,
          { colour: "#070405", ink: 0 },
        ),
        rigid(
          new SphereGeometry(r * 0.12, 8, 6),
          m(r * 0.99, [1, 1, 0.4]),
          world(`eye${s}`),
          eye,
          { colour: "#ffffff", ink: 0, shine: 0.6 },
        ),
      );
    }
    const lid: Paint = { colour: shade(look.skin, 0.84), ink: 0.35, soft: 1 };
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.6);
    kit.pieces.push(
      rigid(
        new SphereGeometry(r * 1.12, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2),
        m(0, [1, 1, 1], tilt),
        world(`lid${s}`),
        at(`lid${s}`),
        lid,
      ),
      rigid(
        new SphereGeometry(
          r * 1.09,
          16,
          4,
          0,
          Math.PI * 2,
          Math.PI * 0.6,
          Math.PI * 0.28,
        ),
        m(0, [1, 1, 1]),
        world(`lid${s}`),
        at("head"),
        lid,
      ),
    );
    if (brows) {
      const brow = new Quaternion()
        .setFromAxisAngle(new Vector3(1, 0, 0), 0.15)
        .multiply(
          new Quaternion().setFromAxisAngle(
            new Vector3(0, 0, 1),
            Math.PI / 2 - 0.12 * side,
          ),
        );
      const colour = look.hair === "none" ? shade(look.skin, 0.55) : dress.hair;
      kit.pieces.push(
        rigid(
          new CapsuleGeometry(0.0046 * h, 0.026 * h, 2, 6),
          new Matrix4().compose(
            new Vector3(0.002 * side, 0, 0.004).multiplyScalar(h).add(offset),
            brow,
            new Vector3(1, 1, 1),
          ),
          world(`brow${s}`),
          at(`brow${s}`),
          { colour, ink: 0.5 },
        ),
      );
    }
  }
}

function lipsOn(kit: Kit, look: Look): void {
  const h = kit.frame.proportions.head;
  const mouthL = kit.frame.position[at("mouthL")] ?? new Vector3();
  const colour = shade(look.skin, 0.78);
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
        rx: 0.0046 * h * (1 - 0.45 * u * u),
        rz: 0.004 * h,
        skin: () => share,
      };
    });
    return tube(rings, { colour, ink: 0.3, soft: 1 }, 8);
  };
  kit.pieces.push(
    lip(0.0028, at("head")),
    lip(-0.0045, at("jaw")),
    rigid(
      new SphereGeometry(1, 10, 6),
      new Matrix4().compose(
        new Vector3(0, mouthL.y - 0.001 * h, mouthL.z - 0.002 * h),
        new Quaternion(),
        new Vector3(0.018, 0.005, 0.006).multiplyScalar(h),
      ),
      new Matrix4(),
      at("jaw"),
      { colour: "#2a1410", ink: 0 },
    ),
  );
}

// A beard round the jaw and up the cheeks, or a moustache under the nose, in the hair's colour.
function whiskers(kit: Kit, look: Look, dress: Dress): void {
  if (look.face === "clean") return;
  const h = kit.frame.proportions.head;
  const fur: Paint = { colour: dress.hair, ink: 0.6 };
  // Measured from the head joint in head units; the jaw's pieces are moved into the jaw's own frame.
  const scale = new Matrix4().makeScale(h, h, h);
  const hinge = kit.frame.local[at("jaw")] ?? new Vector3();
  const jaw = kit.on(
    "jaw",
    new Matrix4().makeTranslation(-hinge.x, -hinge.y, -hinge.z).multiply(scale),
  );
  const head = kit.on("head", scale);
  if (look.face === "beard") {
    jaw(ball(1), fur, { at: [0, -0.014, 0.068], size: [0.034, 0.03, 0.028] });
    for (const side of [1, -1]) {
      jaw(ball(1), fur, {
        at: [0.042 * side, 0.004, 0.052],
        size: [0.026, 0.028, 0.024],
      });
      head(ball(1), fur, {
        at: [0.062 * side, 0.04, 0.028],
        size: [0.018, 0.034, 0.02],
      });
    }
  }
  for (const side of [1, -1])
    head(pill(), fur, {
      at: [0.018 * side, 0.038, 0.104],
      size: [0.0062, 0.011, 0.0062],
      turn: [0, 0, (Math.PI / 2 - 0.35) * side],
    });
}

// A hard head: a robot's rounded box with an antenna, a block's cube, a pixel head's steps.
function hardHead(kit: Kit, plan: HeadPlan, look: Look, dress: Dress): void {
  const put = kit.on(
    "head",
    skullSpace(kit.frame, plan.crown.centre, plan.crown.radii),
  );
  const skin: Paint = {
    colour: look.skin,
    metal: look.species === "robot" ? 0.6 : 0,
  };
  if (look.species === "pixel") {
    put(box(), skin, { size: [1.9, 1.5, 1.8] });
    put(box(), skin, { at: [0, 0.75, -0.1], size: [1.6, 0.6, 1.5] });
    put(
      box(),
      { colour: shade(look.skin, 0.75) },
      { at: [0, -0.62, 0.5], size: [1.1, 0.5, 0.9] },
    );
    return;
  }
  put(box(), skin, {
    size: look.species === "block" ? [2, 2, 2] : [1.85, 1.9, 1.85],
  });
  if (look.species === "robot") {
    put(
      cylinder(),
      { colour: dress.dark, metal: 0.6 },
      { at: [0, 1.25, 0], size: [0.08, 0.6, 0.08] },
    );
    put(
      ball(1),
      { colour: dress.accent, shine: 1.4 },
      { at: [0, 1.6, 0], size: [0.2, 0.2, 0.2] },
    );
    for (const side of [1, -1])
      put(
        cylinder(),
        { colour: dress.dark, metal: 0.6 },
        {
          at: [0.98 * side, 0, 0],
          size: [0.32, 0.12, 0.32],
          turn: [0, 0, Math.PI / 2],
        },
      );
    put(
      box(),
      { colour: "#1a1820" },
      { at: [0, -0.5, 0.92], size: [0.8, 0.22, 0.06] },
    );
  }
}

export function faceOf(
  kit: Kit,
  plan: HeadPlan,
  look: Look,
  dress: Dress,
): void {
  if (plan.hard) hardHead(kit, plan, look, dress);
  eyesOn(kit, plan, look, dress);
  if (plan.lips) lipsOn(kit, look);
  if (!plan.hard) whiskers(kit, look, dress);
}
