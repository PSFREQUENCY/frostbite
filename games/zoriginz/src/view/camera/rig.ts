import { PerspectiveCamera, Vector3 } from "three";

// The camera: one rig that eases (critically damped springs, never a snap) toward a pose — where it stands, what it looks at, how wide
// it sees — chosen by what is happening. It follows behind the wanderer and a little above, looking past the head to the path ahead;
// its turn lags the wanderer's, so a sharp turn shows the profile before it swings round; it frames both faces in a conversation, widens
// for a crowd, flies for the story's moments, and the player can turn it, tilt it and pull it in or out. Nothing comes between it and
// the wanderer: a wall pulls it in, and it never sinks into the ground.
export type Intent =
  | { readonly kind: "climb"; readonly wall: Vector3 }
  | { readonly kind: "converse"; readonly other: Vector3 }
  | { readonly kind: "follow" }
  | {
      readonly kind: "group";
      readonly centre: Vector3;
      readonly spread: number;
    }
  | {
      readonly kind: "moment";
      readonly shot: "arrival" | "summit" | "tunnel" | "wheel";
      readonly since: number;
      readonly target: Vector3;
    };

export interface Subject {
  readonly heading: number;
  readonly position: Vector3;
  readonly speed: number;
}

export interface Pose {
  readonly at: Vector3;
  readonly fov: number;
  readonly look: Vector3;
  // How far the sharp field reaches round what is looked at (metres), for the focal dissolve.
  readonly range: number;
}

export interface Rig {
  readonly camera: PerspectiveCamera;
  // The pose the rig is easing toward, and where the eye is sharp.
  focus(): { readonly point: Vector3; readonly range: number };
  // The field of view the rig wants, in degrees (the stage opens it out on a tall screen).
  fov(): number;
  orbit(yaw: number, pitch: number): void;
  update(
    dt: number,
    subject: Subject,
    intent: Intent,
    time: number,
    blocked: (from: Vector3, to: Vector3) => number,
    ground: (x: number, z: number) => number,
  ): void;
  zoom(by: number): void;
}

// Unity-style smooth damping: reaches the target in about `smooth` seconds without overshoot.
export function damp(
  current: number,
  target: number,
  velocity: { v: number },
  smooth: number,
  dt: number,
): number {
  const omega = 2 / Math.max(1e-4, smooth);
  const x = omega * dt;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = current - target;
  const temp = (velocity.v + omega * change) * dt;
  velocity.v = (velocity.v - omega * temp) * decay;
  return target + (change + temp) * decay;
}

const wrap = (angle: number): number =>
  Math.atan2(Math.sin(angle), Math.cos(angle));

// The pose each intent asks for, before the wall and the ground have their say.
export function poseFor(
  subject: Subject,
  intent: Intent,
  yaw: number,
  pitch: number,
  distance: number,
  time: number,
  camera: Vector3,
): Pose {
  const head = subject.position.clone().add(new Vector3(0, 1.55, 0));
  const forward = new Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  if (intent.kind === "converse") {
    const between = head.clone().lerp(intent.other, 0.5);
    const line = intent.other.clone().sub(head).setY(0);
    const apart = Math.max(0.6, line.length());
    line.normalize();
    const side = new Vector3(-line.z, 0, line.x);
    // Stand on whichever side the camera already is, a little behind the wanderer's shoulder.
    if (side.dot(camera.clone().sub(between)) < 0) side.negate();
    const at = between
      .clone()
      .addScaledVector(side, 1.4 + apart * 0.55)
      .addScaledVector(line, -apart * 0.35)
      .add(new Vector3(0, 0.12, 0));
    return {
      at,
      fov: 40,
      look: between.clone().add(new Vector3(0, -0.08, 0)),
      range: apart * 0.6 + 0.8,
    };
  }
  if (intent.kind === "group") {
    const at = intent.centre
      .clone()
      .addScaledVector(forward, -(6 + intent.spread))
      .add(new Vector3(0, 3.2, 0));
    return {
      at,
      fov: 52,
      look: intent.centre.clone().add(new Vector3(0, 1.1, 0)),
      range: intent.spread + 3,
    };
  }
  if (intent.kind === "climb") {
    const out = subject.position.clone().sub(intent.wall).setY(0).normalize();
    const along = new Vector3(-out.z, 0, out.x);
    const at = head
      .clone()
      .addScaledVector(out, 7.5)
      .addScaledVector(along, 3)
      .add(new Vector3(0, 1.6, 0));
    return {
      at,
      fov: 54,
      look: head.clone().add(new Vector3(0, -0.4, 0)),
      range: 5,
    };
  }
  if (intent.kind === "moment") {
    const t = time - intent.since;
    if (intent.shot === "arrival") {
      const angle = yaw + Math.PI + t * 0.32;
      const at = intent.target
        .clone()
        .add(
          new Vector3(
            Math.sin(angle) * 13,
            5.5 - t * 0.4,
            Math.cos(angle) * 13,
          ),
        );
      return {
        at,
        fov: 50,
        look: intent.target.clone().add(new Vector3(0, 2, 0)),
        range: 16,
      };
    }
    if (intent.shot === "tunnel") {
      // Up and back over the square, looking down through the land at the tunnel glowing under it.
      const rise = Math.min(1, t / 2.2);
      const at = intent.target
        .clone()
        .addScaledVector(forward, -10 - 16 * rise)
        .add(new Vector3(0, 6 + 20 * rise, 0));
      return {
        at,
        fov: 52,
        look: intent.target.clone().add(new Vector3(0, -2, 0)),
        range: 30,
      };
    }
    if (intent.shot === "wheel") {
      const rise = Math.min(1, t / 1.6);
      const at = intent.target
        .clone()
        .addScaledVector(forward, -12 - 30 * rise)
        .add(new Vector3(0, 4 + 42 * rise, 0));
      return {
        at,
        fov: 55,
        look: intent.target.clone().add(new Vector3(0, 1, 0)),
        range: 40,
      };
    }
    const at = head
      .clone()
      .addScaledVector(forward, -5)
      .add(new Vector3(0, 0.9, 0));
    return { at, fov: 58, look: intent.target.clone(), range: 30 };
  }
  // Following: behind, above the head, looking past it to where the wanderer is going; wider and further back at a run.
  const back = distance * (1 + Math.min(subject.speed, 5) * 0.06);
  const lift = 0.35 + pitch * back;
  const at = head
    .clone()
    .addScaledVector(forward, -back * Math.cos(pitch))
    .add(new Vector3(0, lift, 0));
  const ahead = new Vector3(
    Math.sin(subject.heading),
    0,
    Math.cos(subject.heading),
  );
  const look = head
    .clone()
    .addScaledVector(ahead, 1 + Math.min(subject.speed, 5) * 0.35)
    .add(new Vector3(0, -0.15, 0));
  return { at, fov: 48 + Math.min(subject.speed, 5) * 1.6, look, range: 3.5 };
}

export function createRig(aspect: number): Rig {
  const camera = new PerspectiveCamera(48, aspect, 0.1, 6000);
  const at = new Vector3(0, 3, -6);
  const look = new Vector3(0, 1.5, 0);
  const speeds = {
    ax: { v: 0 },
    ay: { v: 0 },
    az: { v: 0 },
    fov: { v: 0 },
    lx: { v: 0 },
    ly: { v: 0 },
    lz: { v: 0 },
  };
  let yaw = 0;
  let turned = 0;
  let tilt = 0.22;
  let distance = 3.8;
  let idle = 99;
  let focus = { point: look.clone(), range: 4 };
  let started = false;
  let fov = 48;
  return {
    camera,
    focus: () => focus,
    fov: () => fov,
    orbit(by, pitch) {
      turned = wrap(turned + by);
      tilt = Math.max(-0.15, Math.min(0.95, tilt + pitch));
      idle = 0;
    },
    update(dt, subject, intent, time, blocked, ground) {
      idle += dt;
      // The camera's turn chases the wanderer's on a slower spring; a turn the player made eases back once they walk on.
      if (subject.speed > 0.5 && idle > 2.5) {
        turned *= Math.exp(-dt * 1.5);
        tilt += (0.22 - tilt) * (1 - Math.exp(-dt * 1.5));
      }
      const goal = subject.heading + turned;
      yaw = started
        ? yaw + wrap(goal - yaw) - wrap(goal - yaw) * Math.exp(-dt / 0.45)
        : goal;
      const pose = poseFor(subject, intent, yaw, tilt, distance, time, at);
      // Nothing between the head and the camera: pull in to just short of whatever is in the way.
      const head = subject.position.clone().add(new Vector3(0, 1.55, 0));
      const reach =
        intent.kind === "moment" ? 1 : Math.min(1, blocked(head, pose.at));
      const want = head.clone().lerp(pose.at, Math.max(0.15, reach - 0.06));
      want.y = Math.max(want.y, ground(want.x, want.z) + 0.45);
      if (!started) {
        at.copy(want);
        look.copy(pose.look);
        fov = pose.fov;
        started = true;
      }
      const smooth =
        intent.kind === "moment"
          ? 0.9
          : intent.kind === "converse"
            ? 0.55
            : 0.28;
      at.set(
        damp(at.x, want.x, speeds.ax, smooth, dt),
        damp(at.y, want.y, speeds.ay, smooth, dt),
        damp(at.z, want.z, speeds.az, smooth, dt),
      );
      look.set(
        damp(look.x, pose.look.x, speeds.lx, smooth * 0.6, dt),
        damp(look.y, pose.look.y, speeds.ly, smooth * 0.6, dt),
        damp(look.z, pose.look.z, speeds.lz, smooth * 0.6, dt),
      );
      fov = damp(fov, pose.fov, speeds.fov, 0.6, dt);
      camera.position.copy(at);
      camera.lookAt(look);
      focus = {
        point: intent.kind === "converse" ? pose.look : head,
        range: pose.range,
      };
    },
    zoom(by) {
      distance = Math.max(1.6, Math.min(9, distance * Math.exp(by)));
      idle = 0;
    },
  };
}
