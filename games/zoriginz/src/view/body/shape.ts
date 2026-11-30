import { Quaternion, Vector3 } from "three";

import type { Frame } from "./frame.ts";
import { headOf } from "./head.ts";
import { at } from "./joints.ts";
import { armOf, handOf, legOf } from "./limbs.ts";

// A body as a sculptor's clay: soft elements (balls, capsules, ellipsoids) whose fields add up, the skin being where the sum reaches
// the threshold, exactly as Blender's metaballs work. The same table builds the body in Blender, where it was shaped and looked at, and
// in the game, which melts it into a mesh once. Each element follows one or more joints and colours its part of the skin.
export const threshold = 0.6;

export type Region =
  | "belt"
  | "boots"
  | "collar"
  | "cuff"
  | "forearm"
  | "shin"
  | "shirt"
  | "skin"
  | "sleeve"
  | "trousers";
export const regions: readonly Region[] = [
  "skin",
  "shirt",
  "sleeve",
  "forearm",
  "cuff",
  "trousers",
  "shin",
  "boots",
  "collar",
  "belt",
];
export type Pass = "body" | "handL" | "handR" | "head";

export interface Grow {
  readonly broad: number;
  readonly feminine: number;
}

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
    grow: {
      broad: options.grow?.broad ?? 0,
      feminine: options.grow?.feminine ?? 0,
    },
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

// A ring of small balls round an axis: a collar, a cuff, a belt.
export function ring(
  centre: Vector3,
  normal: Vector3,
  across: Vector3,
  count: number,
  visible: number,
  options: Options,
): Element[] {
  const turn = new Quaternion().setFromUnitVectors(
    yAxis,
    normal.clone().normalize(),
  );
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    const offset = new Vector3(
      Math.cos(angle) * across.x,
      0,
      Math.sin(angle) * across.z,
    ).applyQuaternion(turn);
    return ball(centre.clone().add(offset), visible, options);
  });
}

export function shapeOf(frame: Frame): Element[] {
  const { torso, width } = frame.proportions;
  const p = (name: string): Vector3 =>
    (frame.position[at(name)] ?? new Vector3()).clone();
  const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z);
  const pelvis = p("pelvis");
  const spine1 = p("spine1");
  const spine2 = p("spine2");
  const chest = p("chest");
  const neck = p("neck");
  const shirt = (
    bones: Options["bones"],
    grow: Partial<Grow> = {},
  ): Options => ({ bones, grow, region: "shirt" });
  const parts: Element[] = [
    ellipsoid(
      pelvis.clone().add(v(0, -0.03 * torso, -0.012)),
      v(0.165 * width, 0.11 * torso, 0.115 * width),
      {
        bones: [["pelvis", 1]],
        grow: { broad: 0.14, feminine: 0.1 },
        region: "trousers",
      },
    ),
    ellipsoid(
      spine1.clone().add(v(0, -0.005, 0.012 * width)),
      v(0.15 * width, 0.12 * torso, 0.11 * width),
      shirt(
        [
          ["spine1", 0.7],
          ["pelvis", 0.3],
        ],
        { broad: 0.3, feminine: -0.06 },
      ),
    ),
    ellipsoid(
      spine2.clone().add(v(0, 0.005, 0.008 * width)),
      v(0.158 * width, 0.125 * torso, 0.115 * width),
      shirt(
        [
          ["spine2", 0.7],
          ["spine1", 0.3],
        ],
        { broad: 0.16, feminine: -0.04 },
      ),
    ),
    ellipsoid(
      chest.clone().add(v(0, 0.02 * torso, 0.006 * width)),
      v(0.172 * width, 0.13 * torso, 0.122 * width),
      shirt([["chest", 1]], { broad: 0.12, feminine: -0.03 }),
    ),
    ellipsoid(
      chest.clone().add(v(0, 0.065 * torso, 0.03 * width)),
      v(0.15 * width, 0.075 * torso, 0.095 * width),
      shirt([["chest", 1]], { broad: 0.1, feminine: -0.1 }),
    ),
    ellipsoid(
      chest.clone().add(v(0, 0.05 * torso, -0.045 * width)),
      v(0.16 * width, 0.11 * torso, 0.08 * width),
      shirt([["chest", 1]], { broad: 0.1 }),
    ),
    ellipsoid(
      chest.clone().add(v(0, 0.11 * torso, -0.025 * width)),
      v(0.165 * width, 0.05 * torso, 0.075 * width),
      shirt(
        [
          ["chest", 0.8],
          ["neck", 0.2],
        ],
        { broad: 0.1, feminine: -0.08 },
      ),
    ),
    capsule(
      chest.clone().add(v(0, 0.12 * torso, -0.01)),
      neck.clone().add(v(0, -0.01, 0)),
      0.043 * width,
      {
        bones: [
          ["neck", 0.5],
          ["chest", 0.5],
        ],
      },
    ),
    ...ring(
      v(0, neck.y, -0.01),
      yAxis,
      v(0.066 * width, 0, 0.062 * width),
      26,
      0.0125 * width,
      {
        bones: [
          ["chest", 0.8],
          ["neck", 0.2],
        ],
        region: "collar",
      },
    ),
    ...ring(
      v(0, pelvis.y + 0.035 * torso, 0),
      yAxis,
      v(0.158 * width, 0, 0.117 * width),
      32,
      0.0118 * width,
      {
        bones: [
          ["pelvis", 0.7],
          ["spine1", 0.3],
        ],
        region: "belt",
      },
    ),
  ];
  for (const side of ["L", "R"] as const)
    parts.push(
      ...armOf(frame, side),
      ...handOf(frame, side),
      ...legOf(frame, side),
    );
  return [...parts, ...headOf(frame)];
}
