import { Group, Quaternion } from "three";

import type { GuestName } from "../../rules/heroes.ts";
import { legReach, poseFor, type Way } from "../poses.ts";
import { picturesRead } from "../people/body/people.ts";
import { rested } from "../holding.ts";
import { seatAngles, type Seat } from "../seat-pose.ts";
import { GuestBody } from "./guest-body.ts";
import { createTail } from "./guest-tail.ts";
import { createSteps, type Steps } from "./guest-steps.ts";
import type { Rigged } from "./hero.ts";
import { clamp, settle, shortest } from "./springs.ts";

// A guest from another project, played as they were made (`art/guests` packs them): their own body, clothes and pictures, and
// their own recorded ways of standing, walking, running, crouching, jumping, swimming and celebrating, each eased into the next. What
// they were never recorded doing here (sitting in a ride, up a wall, on hands and knees) they do as every hero does, by the same angles
// (`poses.ts`, `seat-pose.ts`). Sid and Chaos are the partner's own models; Chaos has a tail besides (`guest-tail.ts`).
const metresPerSecond = 0.3;
const sides = ["l", "r"] as const;

function sitDown(body: GuestBody, seat: Exclude<Seat, null>, crank: number) {
  const { lean } = seatAngles(seat, 0, crank);
  body.turn("spine_02", lean);
  body.turn("head", -lean * 0.8);
  sides.forEach((side, k) => {
    const to = seatAngles(seat, k, crank);
    const out = k === 0 ? 1 : -1;
    body.turn(`thigh_${side}`, to.hip, 0, out * to.spread);
    body.turn(`calf_${side}`, to.knee);
    body.turn(`foot_${side}`, -(to.hip + to.knee) * 0.7);
    body.turn(`upperarm_${side}`, to.shoulder, 0, -out * 0.12);
    body.turn(`lowerarm_${side}`, to.elbow);
  });
}
function holdOn(body: GuestBody, way: Way, pace: number, time: number): void {
  const pose = poseFor(way, pace, time, -1);
  body.turn("spine_01", pose.lean, pose.twist);
  body.turn("head", pose.neck);
  sides.forEach((side, k) => {
    const leg = pose.legs[k] ?? pose.legs[0];
    const arm = pose.arms[k] ?? pose.arms[0];
    const out = k === 0 ? 1 : -1;
    body.turn(`thigh_${side}`, leg.hip, 0, out * leg.spread);
    body.turn(`calf_${side}`, leg.knee);
    body.turn(`foot_${side}`, -(leg.hip + leg.knee) * 0.6);
    // (The arms hang a little out from the body as they were recorded.)
    body.turn(`upperarm_${side}`, arm.shoulder, 0, out * arm.out);
    body.turn(`lowerarm_${side}`, arm.elbow);
  });
  if (!pose.planted) return;
  const half = body.hip / 2;
  const reach = Math.max(
    ...pose.legs.map((leg) => legReach(leg, half, half, 0.06)),
  );
  body.lift = reach - body.hip;
}
// The ways nobody recorded: the limbs are held as told.
const held = (way: Way): boolean =>
  way === "climb" || way === "hang" || way === "crawl" || way === "sit";

export function riggedGuest(name: GuestName, height: number): Rigged {
  const body = new GuestBody(name);
  const tail = createTail(body);
  const size = height / body.tall;
  const root = new Group();
  root.name = `model-${name.toLowerCase()}`;
  root.scale.setScalar(size);
  root.add(body.root);
  // Nobody is seen before their pictures are.
  body.root.visible = false;
  void picturesRead().then(() => {
    body.root.visible = true;
  });
  root.updateMatrixWorld(true);
  const limbs = rested(body.limbs);
  const steps: Steps = createSteps(body);
  const facing = new Quaternion();
  let [time, crank, yaw, bank, begun, alone] = [0, 0, 0, 0, false, 0];
  return {
    hip: body.hip * size,
    limbs,
    ready: () => body.root.visible,
    root,
    update(pace, dt, cheering, seat = null, way = "upright", air = -1) {
      time += dt;
      const still = seat !== null || held(way);
      const speed = still ? 0 : (pace * metresPerSecond) / size;
      // How fast it is turning, from the way it faces now.
      root.updateWorldMatrix(true, false);
      root.getWorldQuaternion(facing);
      const now = 2 * Math.atan2(facing.y, facing.w);
      const turned =
        begun && dt > 0 ? clamp(shortest(yaw, now) / dt, -8, 8) : 0;
      [yaw, begun] = [now, true];
      bank +=
        ((still ? 0 : clamp(-turned * 0.05, -0.22, 0.22) * steps.going) -
          bank) *
        settle(8, dt);
      // Left standing a while, they throw an arm up to whoever is watching.
      const resting = !still && speed === 0 && air < 0 && way === "upright";
      alone = resting ? alone + dt : 0;
      const showing = alone % 11 > 8;
      steps.step(
        still
          ? "Stand"
          : cheering || showing
            ? "Celebrate"
            : way === "swim"
              ? "Swim"
              : air >= 0 || way === "fly"
                ? "JumpFallLand"
                : way === "crouch"
                  ? speed > 0
                    ? "CrouchWalk"
                    : "Crouch"
                  : null,
        speed,
        way === "fly" ? 0.45 : air,
        dt,
      );
      body.lift = way === "swim" ? -body.hip + 0.04 : 0;
      crank += dt * (pace > 0 ? 3 + pace * 0.25 : 0.4);
      if (seat !== null) sitDown(body, seat, crank);
      else if (held(way)) holdOn(body, way, pace, time);
      else {
        body.turn("spine_01", 0, 0, bank);
        // Standing, they look about them.
        if (steps.going < 0.1 && air < 0)
          body.turn(
            "head",
            0.04 * Math.sin(time * 0.53),
            0.35 * Math.sin(time * 0.41) * Math.sin(time * 0.17 + 1),
          );
      }
      tail?.swing(speed, turned, air >= 0 || way === "fly", dt);
      body.settle(seat === "board" || seat === "deck");
    },
  };
}
