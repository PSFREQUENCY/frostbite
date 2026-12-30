import type { PerspectiveCamera } from "three";

import { keepInCave } from "./cave-shell.ts";

// The camera, as poses to cut or glide between. While walking it rides behind the hero's shoulder and swings round behind them as they turn
// (a turn of more than a right angle, toward the camera, leaves it where it is), so what is in front of the hero is in front of the
// player. It comes in close in a narrow street or a shop and pulls back over a square, on a ride or at a run, and drops low with a crouch.
// When something matters it cuts in close: a face while an offer waits, hands when a spot is used. It never goes under the ground (a
// hillside). A new kind of shot is a new intent here; the scene only says which intent the moment calls for.
export type Vec = readonly [number, number, number];
export interface Pose {
  readonly fov: number;
  readonly from: Vec;
  readonly look: Vec;
}
export type Intent =
  "follow" | "hands" | "ride" | "sky" | "talk" | "vista" | "window";
// Who the camera is on: where they stand (metres) and the way they face (radians from east toward south).
export interface Subject {
  readonly heading: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
// What the camera knows of the place: how open it is round the hero (0 a narrow street, 1 a square), whether they are indoors, low (a
// crouch or a crawl), and how fast they go (0 to 1).
export interface Room {
  // Between walls: how far from a face toward a place the camera can go and still see it (`framing.ts`).
  readonly clear?: (face: Vec, to: Vec) => Vec;
  readonly indoors: boolean;
  readonly low: boolean;
  readonly open: number;
  // Shut in high up, aboard a saucer: how far from its middle (x, z in metres) the camera may stand, and the floor it stands on.
  readonly sealed?: {
    readonly floor: number;
    readonly reach: number;
    readonly x: number;
    readonly z: number;
  } | null;
  readonly speed: number;
  // How tall whoever it is on stands (metres), horns, hat and all, to keep a head in the frame of a close-up.
  readonly tall?: number;
}

const closeUps: readonly Intent[] = ["hands", "talk"];
const anyRoom: Room = { indoors: false, low: false, open: 0.5, speed: 0 };
// The way the camera looks before the hero has turned it: north.
export const northward = -Math.PI / 2;

const mix = (from: number, to: number, part: number): number =>
  from + (to - from) * part;

export function poseFor(
  intent: Intent,
  { heading, x, y, z }: Subject,
  yaw = northward,
  room: Room = anyRoom,
): Pose {
  const ahead = Math.cos(heading);
  const aside = Math.sin(heading);
  const back = (far: number, high: number, lead: number, fov: number): Pose => {
    const fx = Math.cos(yaw);
    const fz = Math.sin(yaw);
    return {
      fov,
      // A little to the right of the hero, so they stand left of the middle and the way ahead is clear.
      from: [x - fx * far - fz * 0.6, y + high, z - fz * far + fx * 0.6],
      look: [x + fx * lead, y + (room.low ? 0.7 : 1.3), z + fz * lead],
    };
  };
  switch (intent) {
    case "follow": {
      if (room.sealed)
        return room.sealed.reach < 5
          ? back(2.7, 1.9, 1.6, 64)
          : back(5.4, 2.5, 2.5, 60);
      if (room.indoors) return back(3.2, 1.9, 2, 58);
      const far = mix(4.4, 7.2, room.open) + room.speed * 1.4;
      const high = mix(2.2, 3.4, room.open) - (room.low ? 0.8 : 0);
      return back(far, high, 3, 52 + room.speed * 8);
    }
    case "hands":
      return {
        fov: 24,
        from: [
          x + ahead * 1.4 + aside * 0.55,
          y + 1.05,
          z + aside * 1.4 - ahead * 0.55,
        ],
        look: [x + ahead * 0.35, y + 0.85, z + aside * 0.35],
      };
    case "ride":
      return back(8.5 + room.speed * 2, 3.4, 6, 58 + room.speed * 6);
    case "sky":
      return back(18, 11, 8, 60);
    case "talk": {
      // The top of the head a hand's breadth under the top of the frame, however tall they are; a little further off from someone big.
      const tall = room.tall ?? 1.75;
      const far = 1.6 + tall * 0.6;
      const middle = tall + 0.14 - far * 0.285;
      return {
        fov: 30,
        from: [
          x + ahead * far - aside * far * 0.35,
          y + middle + 0.15,
          z + aside * far + ahead * far * 0.35,
        ],
        look: [x, y + middle, z],
      };
    }
    case "window": {
      // At an open window, leaning on the sill: the town outside it, from up here.
      const at = room.sealed ?? { reach: 0, x, z };
      return {
        fov: 62,
        from: [at.x + ahead * at.reach, y + 1.6, at.z + aside * at.reach],
        look: [x + ahead * 14, y - 0.4, z + aside * 14],
      };
    }
    case "vista":
      // Over the shoulder of someone sitting up high, the whole city spread out ahead and below them.
      return {
        fov: 62,
        from: [
          x - ahead * 4.6 - aside * 1.6,
          y + 2.2,
          z - aside * 4.6 + ahead * 1.6,
        ],
        look: [x + ahead * 60, y - 9, z + aside * 60],
      };
  }
}

const blend = (from: Vec, to: Vec, part: number): Vec => [
  from[0] + (to[0] - from[0]) * part,
  from[1] + (to[1] - from[1]) * part,
  from[2] + (to[2] - from[2]) * part,
];
// The turn from one angle to another, the short way round (-pi to pi).
export const turnTo = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

export interface Rig {
  // Points the camera for this moment: a cut into or out of a close-up, a glide otherwise. `moving` lets it swing round behind the hero.
  aim(
    intent: Intent,
    subject: Subject,
    dt: number,
    moving?: boolean,
    room?: Room,
  ): void;
  apply(camera: PerspectiveCamera): void;
  cut(pose: Pose): void;
  // How open the ground is round a point (metres): the share of rays that run 14 metres without meeting a building.
  openness(x: number, z: number): number;
  pose(): Pose;
  // Puts the camera exactly at a pose (a shot's), keeping the way it looks for after, when it cuts back to the hero.
  set(pose: Pose): void;
  // The way the camera looks, which the stick's "up" means (radians from east toward south).
  yaw(): number;
}

// A camera that would stand inside a building is pulled in toward the subject until it is over open ground, and lifted as it comes in,
// so the subject stays in view. `inside` says whether a ground point (metres) is inside a building.
export function pulledIn(
  pose: Pose,
  inside: (x: number, z: number) => boolean,
): Pose {
  const [x, y, z] = pose.from;
  const [lx, , lz] = pose.look;
  for (let part = 1; part > 0.05; part -= 0.05) {
    const at: Vec = [
      lx + (x - lx) * part,
      y + (1 - part) * 3,
      lz + (z - lz) * part,
    ];
    if (!inside(at[0], at[2])) return part === 1 ? pose : { ...pose, from: at };
  }
  return pose;
}

// Brought in under a saucer's dome.
function within([x, y, z]: Vec, at: NonNullable<Room["sealed"]>): Vec {
  const [dx, dz] = [x - at.x, z - at.z];
  const part = Math.min(1, at.reach / Math.max(0.01, Math.hypot(dx, dz)));
  // Under a flat's ceiling too, and in its corners, but not in its walls.
  if (at.reach < 5) {
    const hold = (d: number): number =>
      Math.max(-at.reach, Math.min(at.reach, d));
    return [at.x + hold(dx), Math.min(at.floor + 2.4, y), at.z + hold(dz)];
  }
  return [at.x + dx * part, Math.max(at.floor + 1, y), at.z + dz * part];
}

export function createRig(
  inside: (x: number, z: number) => boolean = () => false,
  // The ground under a point (metres), which the camera keeps above.
  ground: (x: number, z: number) => number = () => 0,
): Rig {
  let now: Pose = { fov: 50, from: [0, 10, 10], look: [0, 0, 0] };
  let last: Intent | null = null;
  let yaw = northward;
  let shut = false;
  // Where they were a moment ago: put somewhere else at once, the camera is there at once too.
  let before: readonly [x: number, z: number] = [0, 0];
  return {
    aim(intent, subject, dt, moving = false, room = anyRoom) {
      const step = Math.max(0, dt);
      // Let into a saucer or out of one, it is there at once, and never comes in through the hull.
      const through = shut !== Boolean(room.sealed);
      shut = Boolean(room.sealed);
      if (through)
        yaw = (room.sealed?.reach ?? 0) > 5 ? northward : subject.heading;
      // Waking up in a room, they are seen from behind, looking the way they do.
      const jumped =
        Math.hypot(subject.x - before[0], subject.z - before[1]) > 8;
      before = [subject.x, subject.z];
      if ((last === null || jumped) && room.indoors && !room.sealed)
        yaw = subject.heading;
      // The camera swings behind the hero while they go, unless they turned to face it.
      const turn = turnTo(yaw, subject.heading);
      if (moving && !closeUps.includes(intent) && Math.abs(turn) < 1.75)
        yaw += turn * (1 - Math.exp(-(intent === "follow" ? 1.8 : 2.6) * step));
      const on = room.sealed
        ? { ...subject, y: Math.max(subject.y, room.sealed.floor) }
        : subject;
      const pose =
        closeUps.includes(intent) || room.indoors
          ? poseFor(intent, on, yaw, room)
          : pulledIn(poseFor(intent, on, yaw, room), inside);
      const [fx, fy, fz] = pose.from;
      const floor = ground(fx, fz) + 0.9;
      const want: Pose = room.sealed
        ? { ...pose, from: within(pose.from, room.sealed) }
        : fy >= floor
          ? pose
          : { ...pose, from: [fx, floor, fz] };
      const cuts =
        last === null ||
        jumped ||
        through ||
        (intent !== last &&
          (closeUps.includes(intent) || closeUps.includes(last)));
      last = intent;
      const part = cuts ? 1 : 1 - Math.exp(-5 * step);
      const from = blend(now.from, want.from, part);
      const face: Vec = [on.x, on.y + (room.low ? 0.9 : 1.5), on.z];
      now = {
        fov: now.fov + (want.fov - now.fov) * part,
        from:
          room.clear === undefined || closeUps.includes(intent)
            ? from
            : room.clear(face, from),
        look: blend(now.look, want.look, part),
      };
    },
    apply(camera) {
      camera.position.set(...now.from);
      keepInCave(camera.position);
      camera.fov = now.fov;
      camera.lookAt(...now.look);
      camera.updateProjectionMatrix();
    },
    cut(pose) {
      now = pose;
      last = null;
      yaw = northward;
    },
    openness(x, z) {
      let clear = 0;
      for (let ray = 0; ray < 8; ray += 1) {
        const angle = (ray * Math.PI) / 4;
        const far = [6, 10, 14].every(
          (reach) =>
            !inside(x + Math.cos(angle) * reach, z + Math.sin(angle) * reach),
        );
        if (far) clear += 1;
      }
      return clear / 8;
    },
    pose: () => now,
    set(pose) {
      const y = pose.look[1];
      now = pose;
      last = null;
      const [fx, fy, fz] = now.from;
      const floor = Math.min(ground(fx, fz) + 0.3, y);
      if (fy < floor) now = { ...now, from: [fx, floor, fz] };
    },
    yaw: () => yaw,
  };
}
