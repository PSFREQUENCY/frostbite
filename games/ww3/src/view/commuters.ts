import { roster } from "../roster/index.ts";
import type { Act } from "./body/animate.ts";
import type { Local, Solo } from "./locals.ts";

// The Undercity's commuters, whole people from the town: on the platform a few waiting for the train (one watching for it at the edge,
// two chatting, one on their phone, two sitting on a bench); and on a ride a carriage of them, sitting along the seats and holding on at
// a pole, swaying as the train speeds up and slows down.

type Spot = readonly [x: number, z: number, yaw: number, pose: string];

const platform: readonly Spot[] = [
  [3.4, -1.6, Math.PI, "stand"],
  [-3.1, 2.0, Math.PI / 2, "stand"],
  [-2.1, 2.0, -Math.PI / 2, "point"],
  [5.4, 0.6, -2.2, "phone"],
  [6.4, 2.35, Math.PI, "seated"],
  [7.5, 2.35, Math.PI, "seated"],
];
const carriage: readonly Spot[] = [
  [2.4, -1.3, 0, "seated"],
  [4.0, -1.3, 0, "seated"],
  [3.2, 1.3, Math.PI, "seated"],
  [5.4, 1.3, Math.PI, "seated"],
  [4.15, 0.25, -Math.PI / 2, "holdOn"],
  [1.9, -0.35, -Math.PI / 2, "phone"],
];

const spotsOf = (now: Solo): readonly Spot[] =>
  now.kind !== "under" ? [] : now.ride === undefined ? platform : carriage;

export function commutersOf(now: Solo): readonly (readonly [string, number])[] {
  const pool = roster.filter((w) => w.fighter.tier !== "npc");
  const where = now.kind === "under" && now.ride !== undefined ? 1 : 0;
  return spotsOf(now).map((_, at) => {
    const who =
      pool[(at * 11 + where * 5 + 3) % pool.length]?.fighter.index ?? 0;
    return [`crowd:commuter:${String(where)}:${String(at)}`, who] as const;
  });
}

export function placeCommuters(now: Solo, local: Local, time: number): void {
  const ride = now.kind === "under" ? (now.ride ?? -1) : -1;
  // How hard the train pulls: forward as it speeds up, back as it brakes.
  const pull = ride >= 0 ? Math.cos(Math.PI * ride) * 0.5 : 0;
  commutersOf(now).forEach(([key, fighter], at) => {
    const spot = spotsOf(now)[at];
    if (spot === undefined) return;
    const [x, z, yaw, pose] = spot;
    const idle = (Math.sin(time * (0.8 + at * 0.21) + at * 2) + 1) / 2;
    const act: Act =
      pose === "seated" || pose === "phone"
        ? { pose, snap: 0.6 }
        : pose === "holdOn"
          ? { mix: Math.abs(pull) * 0.3, next: "stand", pose }
          : {
              mix: idle * 0.5,
              next: pose === "point" ? "point" : "flex",
              pose: "stand",
            };
    local(key, fighter, act, x, z, yaw + pull * 0.15);
  });
}
