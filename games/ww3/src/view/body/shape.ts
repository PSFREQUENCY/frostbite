import { Quaternion, Vector3 } from "three";

import type { Frame } from "./frame.ts";
import { at } from "./joints.ts";

// A wrestler as a sculptor's clay: soft elements (balls, capsules, ellipsoids) whose fields add up, the skin being where the sum reaches
// the threshold, exactly as Blender's metaballs work. Each element follows one or more joints, colours its region of the skin (a top's
// chest, the trunks, the kneepads, the boots...) and grows by its share of each build (broad shoulders, a feminine figure, muscle, a
// belly), so one melted body serves every wrestler from the leanest cruiserweight to the roundest super heavyweight.
export const threshold = 0.6;

export const regions = [
  "skin",
  "hand",
  "chest",
  "belly",
  "sleeve",
  "forearm",
  "cuff",
  "trunks",
  "thigh",
  "knee",
  "shin",
  "boots",
  "belt",
  "muzzle",
  "horn",
] as const;
export type Region = (typeof regions)[number];
export type Pass = "body" | "handL" | "handR" | "head";

export const grows = ["broad", "feminine", "muscle", "belly"] as const;
export type Grow = Readonly<Record<(typeof grows)[number], number>>;
export const plain: Grow = { belly: 0, broad: 0, feminine: 0, muscle: 0 };

export interface Element {
  readonly bones: readonly (readonly [number, number])[];
  readonly centre: Vector3;
  readonly grow: Grow;
  readonly half: number;
  readonly kind: "ball" | "capsule" | "ellipsoid";
  readonly negative: boolean;
  readonly only: "feminine" | null;
  readonly pass: Pass;
  readonly radii: Vector3;
  readonly radius: number;
  readonly region: Region;
  readonly stiffness: number;
  readonly turn: Quaternion;
}

export interface Options {
  readonly bones: readonly (readonly [string, number])[];
  readonly grow?: Partial<Grow>;
  readonly negative?: boolean;
  readonly only?: "feminine";
  readonly pass?: Pass;
  readonly region?: Region;
  readonly stiffness?: number;
}

// How far a field reaches for the skin to stand `visible` out from the element's core.
export const reachFor = (visible: number, stiffness: number): number =>
  visible / Math.sqrt(1 - Math.cbrt(threshold / stiffness));

const xAxis = new Vector3(1, 0, 0);
export const yAxis = new Vector3(0, 1, 0);
const one = new Vector3(1, 1, 1);

function element(
  kind: Element["kind"],
  centre: Vector3,
  size: { half: number; radii: Vector3; visible: number; turn: Quaternion },
  options: Options,
): Element {
  const stiffness = options.stiffness ?? 3;
  return {
    bones: options.bones.map(([name, weight]) => [at(name), weight] as const),
    centre,
    grow: { ...plain, ...options.grow },
    half: size.half,
    kind,
    negative: options.negative ?? false,
    only: options.only ?? null,
    pass: options.pass ?? "body",
    radii: size.radii,
    radius: reachFor(size.visible, stiffness),
    region: options.region ?? "skin",
    stiffness,
    turn: size.turn,
  };
}

export const ball = (
  centre: Vector3,
  visible: number,
  options: Options,
): Element =>
  element(
    "ball",
    centre,
    { half: 0, radii: one, turn: new Quaternion(), visible },
    options,
  );

export function capsule(
  from: Vector3,
  to: Vector3,
  visible: number,
  options: Options,
): Element {
  const axis = to.clone().sub(from);
  const length = axis.length();
  const turn = new Quaternion().setFromUnitVectors(
    xAxis,
    length > 0 ? axis.normalize() : xAxis,
  );
  return element(
    "capsule",
    from.clone().add(to).multiplyScalar(0.5),
    { half: length / 2, radii: one, turn, visible },
    options,
  );
}

export const ellipsoid = (
  centre: Vector3,
  radii: Vector3,
  options: Options,
  turn = new Quaternion(),
): Element =>
  element("ellipsoid", centre, { half: 0, radii, turn, visible: 1 }, options);

// Where a joint stands in the bound pose.
export const jointAt = (frame: Frame, name: string): Vector3 =>
  (frame.position[at(name)] ?? new Vector3()).clone();
export const v = (x: number, y: number, z: number): Vector3 =>
  new Vector3(x, y, z);

// The trunk: hips in trunks, a belly that can round out, a chest and back that broaden and bulk up, the traps and the neck, and a thin
// disc at the top of the trunks whose rim stands proud of the skin as the waistband.
export function torsoOf(frame: Frame): Element[] {
  const { torso, width } = frame.proportions;
  const pelvis = jointAt(frame, "pelvis");
  const spine1 = jointAt(frame, "spine1");
  const spine2 = jointAt(frame, "spine2");
  const chest = jointAt(frame, "chest");
  const neck = jointAt(frame, "neck");
  const part = (
    centre: Vector3,
    radii: Vector3,
    region: Region,
    bones: Options["bones"],
    grow: Partial<Grow>,
  ): Element => ellipsoid(centre, radii, { bones, grow, region });
  return [
    part(
      pelvis.clone().add(v(0, -0.03 * torso, -0.012)),
      v(0.165 * width, 0.11 * torso, 0.115 * width),
      "trunks",
      [["pelvis", 1]],
      { belly: 0.12, broad: 0.1, feminine: 0.12, muscle: 0.04 },
    ),
    part(
      spine1.clone().add(v(0, -0.005, 0.012 * width)),
      v(0.15 * width, 0.12 * torso, 0.11 * width),
      "belly",
      [
        ["spine1", 0.7],
        ["pelvis", 0.3],
      ],
      { belly: 0.3, broad: 0.22, feminine: -0.06, muscle: 0.06 },
    ),
    part(
      spine1.clone().add(v(0, 0.01 * torso, 0.05 * width)),
      v(0.12 * width, 0.11 * torso, 0.08 * width),
      "belly",
      [
        ["spine1", 0.6],
        ["spine2", 0.4],
      ],
      { belly: 0.75, broad: 0.08, feminine: -0.1 },
    ),
    part(
      spine2.clone().add(v(0, 0.005, 0.008 * width)),
      v(0.158 * width, 0.125 * torso, 0.115 * width),
      "belly",
      [
        ["spine2", 0.7],
        ["spine1", 0.3],
      ],
      { belly: 0.22, broad: 0.16, feminine: -0.05, muscle: 0.08 },
    ),
    part(
      chest.clone().add(v(0, 0.02 * torso, 0.006 * width)),
      v(0.172 * width, 0.13 * torso, 0.122 * width),
      "chest",
      [["chest", 1]],
      { belly: 0.08, broad: 0.14, feminine: -0.03, muscle: 0.1 },
    ),
    part(
      chest.clone().add(v(0, 0.06 * torso, 0.034 * width)),
      v(0.15 * width, 0.08 * torso, 0.095 * width),
      "chest",
      [["chest", 1]],
      { broad: 0.1, feminine: -0.1, muscle: 0.24 },
    ),
    part(
      chest.clone().add(v(0, 0.05 * torso, -0.045 * width)),
      v(0.16 * width, 0.11 * torso, 0.08 * width),
      "chest",
      [["chest", 1]],
      { broad: 0.14, muscle: 0.12 },
    ),
    part(
      chest.clone().add(v(0, 0.115 * torso, -0.025 * width)),
      v(0.165 * width, 0.05 * torso, 0.075 * width),
      "chest",
      [
        ["chest", 0.8],
        ["neck", 0.2],
      ],
      { broad: 0.12, feminine: -0.08, muscle: 0.3 },
    ),
    capsule(
      chest.clone().add(v(0, 0.12 * torso, -0.01)),
      neck.clone().add(v(0, -0.01, 0)),
      0.047 * width,
      {
        bones: [
          ["neck", 0.5],
          ["chest", 0.5],
        ],
        grow: { muscle: 0.25 },
      },
    ),
    ellipsoid(
      v(0, pelvis.y + 0.05 * torso, 0.004),
      v(0.168 * width, 0.022 * torso, 0.124 * width),
      {
        bones: [
          ["pelvis", 0.7],
          ["spine1", 0.3],
        ],
        grow: { belly: 0.22, broad: 0.12, feminine: 0.05, muscle: 0.05 },
        region: "belt",
        stiffness: 4,
      },
    ),
  ];
}
