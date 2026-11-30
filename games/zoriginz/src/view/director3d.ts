import { PerspectiveCamera, Vector3 } from "three";

import type { Verb, World } from "../rules/types.ts";
import type { SceneModel } from "../screen/scene.ts";
import type { PoseName } from "./body/poses.ts";
import type { Intent } from "./camera/rig.ts";
import type { Soul } from "./crowd.ts";
import { ledgeOf } from "./peaks.ts";
import { chunkSize, spireCentre } from "./space.ts";
import type { Obstacle, Walker } from "./walker.ts";

// Where the wanderer is in each kind of scene, and what the camera should do about it.
export interface Cues {
  // The last deed the rules accepted (when, to whom, which), the narrator speaking, and when the wheel of time last turned.
  readonly deed: {
    readonly at: number;
    readonly target: number;
    readonly verb: Verb;
  } | null;
  // When a stretch of the tunnel was last dug, or the village last went under it.
  readonly dug: number;
  readonly speaking: boolean;
  readonly wheel: number;
}

// Where the hands push the wanderer, relative to the camera (x to the right, z ahead, each -1 to 1), and whether to run.
export interface Hands {
  readonly push: { readonly x: number; readonly z: number };
  readonly run: boolean;
}

export interface Placed {
  // A flat floor under the feet (a ledge, the summit) instead of the land, or null.
  readonly feetOn: ((x: number, z: number) => number) | null;
  readonly heading: number;
  readonly look: Vector3 | null;
  readonly plateau: Vector3;
  readonly pose: PoseName | null;
  readonly position: Vector3;
  readonly speed: number;
  // The spire's core while climbing, or null.
  readonly wall: Vector3 | null;
}

const deedPoses: Readonly<Record<Verb, PoseName>> = {
  bribe: "bribe",
  observe: "observe",
  offer: "offer",
  protect: "protect",
  sabotage: "sabotage",
  steal: "steal",
  teach: "teach",
  threaten: "threaten",
  trade: "trade",
};
export const poseOfDeed = (verb: Verb): PoseName => deedPoses[verb];

export function placeWanderer(
  state: World,
  model: SceneModel,
  walker: Walker,
  hands: Hands,
  camera: PerspectiveCamera,
  dt: number,
  ground: (x: number, z: number) => number,
  obstacles: readonly Obstacle[],
  chunk: { readonly x: number; readonly y: number },
): Placed {
  const offset = new Vector3(chunk.x * chunkSize, 0, chunk.y * chunkSize);
  if (state.climb.band > 0) {
    const peak = state.climb.peak;
    const centre = spireCentre(state.seed, peak);
    const summit = ledgeOf(state.seed, peak, 6).sub(offset);
    if (model.mode === "summit" || state.climb.band >= 6) {
      // On the summit, the wanderer stands eight metres from the plateau's middle, on the side they climbed, facing it.
      const home = new Vector3(-centre.x, 0, -centre.z).normalize();
      const position = summit.clone().addScaledVector(home, 8);
      return {
        feetOn: () => summit.y,
        heading: Math.atan2(summit.x - position.x, summit.z - position.z),
        look: null,
        plateau: summit,
        pose: "kneel",
        position,
        speed: 0,
        wall: null,
      };
    }
    const ledge = ledgeOf(state.seed, peak, state.climb.band).sub(offset);
    const wall = new Vector3(centre.x, ledge.y, centre.z).sub(
      new Vector3(offset.x, 0, offset.z),
    );
    return {
      feetOn: () => ledge.y - 1,
      heading: Math.atan2(wall.x - ledge.x, wall.z - ledge.z),
      look: null,
      plateau: summit,
      pose: "climb",
      position: ledge.clone().setY(ledge.y - 1),
      speed: 0,
      wall,
    };
  }
  const forward = camera.getWorldDirection(new Vector3()).setY(0);
  if (forward.lengthSq() < 1e-6) forward.set(0, 0, -1);
  forward.normalize();
  const right = new Vector3(-forward.z, 0, forward.x);
  const push = forward
    .multiplyScalar(hands.push.z)
    .add(right.multiplyScalar(hands.push.x));
  walker.update(dt, { x: push.x, z: push.z }, hands.run, ground, obstacles);
  return {
    feetOn: null,
    heading: walker.heading(),
    look: null,
    plateau: new Vector3(),
    pose: null,
    position: walker.position.clone(),
    speed: walker.speed(),
    wall: null,
  };
}

export function intentFor(
  model: SceneModel,
  placed: Placed,
  soul: Soul | undefined,
  souls: readonly Soul[],
  cues: Cues,
  arrival: number,
  time: number,
  inPlace: boolean,
): Intent {
  if (model.mode === "summit")
    return {
      kind: "moment",
      shot: "summit",
      since: 0,
      target: placed.plateau.clone().add(new Vector3(0, 6.5, 0)),
    };
  if (placed.wall !== null) return { kind: "climb", wall: placed.wall };
  const square = new Vector3(0, placed.position.y, 0);
  if (time - cues.dug < 6.5)
    return { kind: "moment", shot: "tunnel", since: cues.dug, target: square };
  if (time - cues.wheel < 3.4)
    return {
      kind: "moment",
      shot: "wheel",
      since: cues.wheel,
      target: inPlace ? square : placed.position,
    };
  if (time - arrival < 4.6 && inPlace)
    return { kind: "moment", shot: "arrival", since: arrival, target: square };
  if (soul !== undefined && soul.position.distanceTo(placed.position) < 6)
    return {
      kind: "converse",
      other: soul.position.clone().add(new Vector3(0, 1.5, 0)),
    };
  const near = souls.filter(
    (one) => one.position.distanceTo(placed.position) < 7,
  );
  if (near.length >= 3 && placed.speed < 0.2) {
    const centre = near
      .reduce((sum, one) => sum.add(one.position), placed.position.clone())
      .multiplyScalar(1 / (near.length + 1));
    const spread = Math.max(
      ...near.map((one) => one.position.distanceTo(centre)),
    );
    return { centre, kind: "group", spread };
  }
  return { kind: "follow" };
}
