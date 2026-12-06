import { PerspectiveCamera, Vector3 } from "three";

// The director's camera: one rig easing toward the shot the moment wants, never snapping. In the ring it keeps everyone in frame from
// the hard camera's side, high enough to see the mat, pulling back as the wrestlers spread and leaning in when they close; on the way to
// the ring it walks backward in front of the wrestler; for a promo or the select screen it frames them head to toe; and a slam or a
// finisher shakes it.

export type Shot =
  | { readonly kind: "ring" }
  | { readonly kind: "entrance"; readonly at: Vector3 }
  | { readonly kind: "close"; readonly at: Vector3; readonly turn: number }
  | { readonly kind: "finisher"; readonly at: Vector3 };

export interface Rig {
  frame(dt: number, shot: Shot, around: readonly Vector3[], time: number): void;
  shake(amount: number): void;
}

export function createRig(camera: PerspectiveCamera): Rig {
  const position = new Vector3(0, 5, 11);
  const look = new Vector3(0, 1, 0);
  const wantPosition = new Vector3();
  const wantLook = new Vector3();
  const centre = new Vector3();
  let fov = 40;
  let shaking = 0;
  return {
    frame(dt, shot, around, time) {
      let wantFov = 40;
      let rate = 3;
      if (shot.kind === "ring") {
        centre.set(0, 0, 0);
        for (const point of around) centre.add(point);
        if (around.length > 0) centre.divideScalar(around.length);
        let spread = 0;
        for (const point of around) spread = Math.max(spread, point.distanceTo(centre));
        const distance = Math.min(13.5, Math.max(9.2, 8 + spread * 1.4));
        wantLook.set(centre.x * 0.8, 0.9, centre.z * 0.7);
        wantPosition.set(centre.x * 0.45, 2.4 + distance * 0.2, centre.z * 0.35 + distance);
        wantFov = 34;
      } else if (shot.kind === "entrance") {
        wantLook.copy(shot.at).add(new Vector3(0, 1.2, 0));
        wantPosition.copy(shot.at).add(new Vector3(Math.sin(time * 0.3) * 1.4, 2.0, 4.6));
        wantFov = 38;
        rate = 2.4;
      } else if (shot.kind === "close") {
        wantLook.copy(shot.at).add(new Vector3(0, 1.15, 0));
        wantPosition.copy(shot.at).add(new Vector3(Math.sin(shot.turn) * 3.6, 1.55, Math.cos(shot.turn) * 3.6));
        wantFov = 34;
      } else {
        wantLook.copy(shot.at).add(new Vector3(0, 0.8, 0));
        wantPosition.copy(shot.at).add(new Vector3(2.6, 1.2, 4.4));
        wantFov = 32;
        rate = 5;
      }
      const ease = 1 - Math.exp(-dt * rate);
      position.lerp(wantPosition, ease);
      look.lerp(wantLook, ease);
      fov += (wantFov - fov) * ease;
      shaking = Math.max(0, shaking - dt * 2.2);
      const jolt = shaking * shaking * 0.16;
      camera.position.set(
        position.x + Math.sin(time * 61) * jolt,
        position.y + Math.sin(time * 47 + 1) * jolt,
        position.z + Math.sin(time * 53 + 2) * jolt * 0.5,
      );
      camera.lookAt(look);
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
    },
    shake(amount) {
      shaking = Math.min(1.2, shaking + amount);
    },
  };
}
