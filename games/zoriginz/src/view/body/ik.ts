import { Bone, Quaternion, Vector3 } from "three";

// Two-bone reaching: the middle joint (a knee, an elbow) bends on its hinge until the chain is as long as the distance to the target,
// then the top joint swings the chain onto the target by the smallest turn, so the knee or elbow keeps pointing the way it did.
const a = new Vector3();
const b = new Vector3();
const c = new Vector3();
const toEnd = new Vector3();
const toTarget = new Vector3();
const swing = new Quaternion();
const parentTurn = new Quaternion();

// `bend` is the sign of the hinge: +1 for a knee (it bends back), -1 for an elbow (it bends forward). `rest` is the middle joint's
// resting turn about x, which the hinge angle is added to.
export function reach(
  top: Bone,
  middle: Bone,
  end: Bone,
  target: Vector3,
  bend: 1 | -1,
  rest = 0,
): void {
  top.getWorldPosition(a);
  middle.getWorldPosition(b);
  end.getWorldPosition(c);
  const upper = a.distanceTo(b);
  const lower = b.distanceTo(c);
  if (upper <= 0 || lower <= 0) return;
  const distance = Math.min(
    upper + lower - 1e-4,
    Math.max(Math.abs(upper - lower) + 1e-4, a.distanceTo(target)),
  );
  const inside = Math.acos(
    Math.min(
      1,
      Math.max(
        -1,
        (upper * upper + lower * lower - distance * distance) /
          (2 * upper * lower),
      ),
    ),
  );
  middle.rotation.x = rest + bend * (Math.PI - inside);
  middle.updateMatrixWorld(true);
  end.getWorldPosition(c);
  toEnd.subVectors(c, a).normalize();
  toTarget.subVectors(target, a).normalize();
  swing.setFromUnitVectors(toEnd, toTarget);
  const parent = top.parent;
  if (parent !== null) {
    parent.getWorldQuaternion(parentTurn);
    // The swing is in the world; in the parent's frame it is the parent's turn undone, swung, and redone.
    top.quaternion.premultiply(
      parentTurn.clone().invert().multiply(swing).multiply(parentTurn),
    );
  } else top.quaternion.premultiply(swing);
  top.updateMatrixWorld(true);
}
