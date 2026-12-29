import { type Object3D, Quaternion, Vector3 } from "three";

// An arm or a leg brought to a place in the world after everything else has posed it: a hand onto a grip, a wheel's rim or a door's handle, a
// foot onto a peg. The elbow (or the knee) goes the way it is asked to, and nothing is ever stretched: out of reach, it points there.
export interface Limb {
  // The upper arm and the forearm (one bone does for a short arm).
  readonly fore: Object3D | null;
  readonly upper: Object3D;
  // Where the palm (or the ankle) is now, in the world.
  readonly end: (into: Vector3) => Vector3;
  // The foot itself, to be laid flat on what it stands on.
  readonly foot?: Object3D;
}
const [from, bend, tip, to, away, elbow] = [0, 0, 0, 0, 0, 0].map(
  () => new Vector3(),
) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
const [turn, up] = [new Quaternion(), new Quaternion()];

// Turns a bone, in the world, by what turns one way into another.
function swing(bone: Object3D, was: Vector3, now: Vector3): void {
  turn.setFromUnitVectors(was.normalize(), now.normalize());
  bone.getWorldQuaternion(up);
  turn.multiply(up);
  bone.parent?.getWorldQuaternion(up);
  bone.quaternion.copy(up.invert().multiply(turn));
  bone.updateWorldMatrix(false, true);
}

// How far short of a place a limb falls at full stretch (metres), and the way there.
export function shortOf(limb: Limb, target: Vector3): Vector3 {
  const { end, fore, upper } = limb;
  upper.updateWorldMatrix(true, true);
  upper.getWorldPosition(from);
  end(tip);
  const long =
    fore === null
      ? from.distanceTo(tip)
      : from.distanceTo(fore.getWorldPosition(bend)) + bend.distanceTo(tip);
  away.copy(target).sub(from);
  const far = away.length();
  return away.setLength(Math.max(0, far - long * 0.985)).clone();
}

export function bring(
  limb: Limb,
  target: Vector3,
  pole: Vector3,
  part = 1,
): void {
  if (part <= 0) return;
  const { end, fore, upper } = limb;
  upper.updateWorldMatrix(true, true);
  upper.getWorldPosition(from);
  end(tip);
  to.copy(tip).lerp(target, Math.min(1, part));
  if (fore === null) {
    swing(upper, tip.sub(from), to.clone().sub(from));
    return;
  }
  fore.getWorldPosition(bend);
  const [a, b] = [from.distanceTo(bend), bend.distanceTo(tip)];
  away.copy(to).sub(from);
  const far = Math.min(
    (a + b) * 0.998,
    Math.max(Math.abs(a - b) + 0.001, away.length()),
  );
  away.normalize();
  const along = (a * a - b * b + far * far) / (2 * far);
  const out = Math.sqrt(Math.max(0, a * a - along * along));
  elbow.copy(pole).addScaledVector(away, -pole.dot(away)).normalize();
  elbow.multiplyScalar(out).addScaledVector(away, along);
  to.copy(from).addScaledVector(away, far);
  const knee = elbow.clone().add(from);
  swing(upper, bend.sub(from), elbow);
  end(tip);
  swing(fore, tip.sub(knee), to.sub(knee));
}
