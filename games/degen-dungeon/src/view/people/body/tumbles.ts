import type { Act } from "./acts.ts";
import { arms, back, both, legs, stand } from "./limb-poses.ts";

// What a body does when it is hit (`bumps.ts` says which, and carries it along the ground). From the front, the chest goes back and the
// head whips forward, and they go back over their heels with their arms going round, or sit down hard, roll on to their back, shake their
// head, get a knee under them and stand up, dusting themselves off. From behind, the head whips back and they run to catch themselves, or
// go down on their hands and knees (`falls.ts`). A shoulder knocked turns them half round. From a car they leap.
// Knocked back on their heels: two quick steps, the arms going round like a mill, and their hands up at the end of it: hey!
export const reelBack: Act = {
  keys: [
    { at: 0, pose: stand },
    {
      at: 0.1,
      pitch: -0.12,
      pose: {
        ...back(-0.3, -0.25, 0.5),
        ...arms([0.75, 0.6], [0.35, 0.45], [0.7, 0.9]),
        ...legs([0.25, -0.3], [0.15, 0.55], [0.2, -0.3]),
      },
    },
    {
      at: 0.27,
      pitch: -0.2,
      pose: {
        ...back(-0.1, -0.1, 0.25),
        ...arms([1.9, -0.5], [0.7, 0.8], [0.5, 0.5]),
        ...legs([0.75, -0.5], [0.95, 0.2], [0.3, 0.2]),
      },
    },
    {
      at: 0.48,
      pitch: -0.14,
      pose: {
        ...back(0.25, 0, 0.1),
        ...arms([-0.5, 1.8], [0.9, 0.6], [0.4, 0.6]),
        ...legs([-0.45, 0.6], [0.25, 0.9], [0.15, 0.25]),
      },
    },
    {
      at: 0.7,
      pitch: -0.02,
      pose: {
        ...back(0.45, 0.1, -0.2),
        ...arms([0.6, 0.2], [0.9, 1], [0.6, 0.5]),
        ...legs([0.65, -0.3], [0.75, 0.6]),
      },
    },
    {
      at: 1,
      pose: {
        ...back(0.12, 0, -0.1),
        ...arms([0.75, 0.75], [0.35, 0.35], [1.5, 1.5]),
        ...legs([0.3, -0.12], [0.3, 0.2]),
      },
    },
    {
      at: 1.4,
      pose: {
        ...back(-0.05, 0, -0.05, 0.1),
        ...arms([0.55, 0.6], [0.45, 0.45], [1.7, 1.7]),
        "head.tilt": 0.15,
        ...both("fore.twist", 0.9),
        ...legs([0.1, -0.08], [0.1, 0.08]),
      },
    },
    { at: 1.9, pose: stand },
  ],
};
// Sent forward: three running steps to stay up, a stop with their hands to their knees, and a look round at whoever it was.
export const reelOn: Act = {
  keys: [
    { at: 0, pose: stand },
    {
      at: 0.1,
      pitch: 0.12,
      pose: {
        ...back(-0.4, -0.25, -0.5),
        ...arms([-0.6, -0.5], [0.4, 0.4], [0.5, 0.5]),
        ...legs([0.35, -0.35], [0.5, 0.15], [0, -0.3]),
      },
    },
    {
      at: 0.28,
      pitch: 0.3,
      pose: {
        ...back(0.25, 0, -0.35),
        ...arms([0.5, 1.5], [0.5, 0.4], [0.4, 0.5]),
        ...legs([1.05, -0.5], [0.75, 0.35], [0.1, -0.5]),
      },
    },
    {
      at: 0.48,
      pitch: 0.32,
      pose: {
        ...back(0.4, 0, -0.35),
        ...arms([1.5, 0.4], [0.45, 0.6], [0.4, 0.5]),
        ...legs([-0.5, 1.1], [0.4, 0.8], [-0.5, 0.1]),
      },
    },
    {
      at: 0.68,
      pitch: 0.2,
      pose: {
        ...back(0.55, 0.05, -0.3),
        ...arms([0.6, 1.1], [0.7, 0.7], [0.3, 0.4]),
        ...legs([0.95, -0.4], [0.75, 0.5], [0.05, -0.4]),
      },
    },
    {
      at: 0.95,
      pitch: 0.05,
      pose: {
        ...back(0.8, 0.1, -0.1),
        ...arms([0.95, 0.9], [0.15, 0.15], [0.25, 0.25]),
        ...legs([0.75, 0.35], [0.85, 0.7]),
      },
    },
    {
      at: 1.3,
      pose: {
        ...back(0.2, 0, 0, 0.9),
        "spine.twist": 0.45,
        ...arms([0.2, 0.3], [0.3, 0.1], [0.5, 0.6]),
        ...legs([0.3, -0.05], [0.35, 0.2]),
      },
    },
    {
      at: 1.65,
      pose: {
        ...back(0, 0, -0.05, 1.05),
        "spine.twist": 0.55,
        ...arms([0.65, 0.05], [0.6, 0.1], [1.5, 0.25]),
        "fore.twistL": 0.9,
        ...legs([0.12, -0.06], [0.12, 0.1]),
      },
    },
    { at: 2.1, pose: stand },
  ],
};
// A shoulder caught in passing (the left one): half turned by it, a step to keep upright, and a look after them.
export const brushL: Act = {
  keys: [
    { at: 0, pose: stand },
    {
      at: 0.12,
      pose: {
        ...back(-0.08, -0.05, 0.15, 0.5),
        "spine.side": -0.25,
        "spine.twist": -0.5,
        ...arms([-0.35, 0.5], [0.25, 0.45], [0.5, 0.7]),
        ...legs([-0.2, 0.2], [0.35, 0.15]),
      },
      roll: -0.1,
      turn: -0.25,
    },
    {
      at: 0.34,
      pose: {
        ...back(0.1, 0, 0, 0.9),
        "spine.twist": -0.35,
        ...arms([0.15, 0.25], [0.3, 0.55], [0.4, 0.5]),
        ...legs([-0.35, 0.3], [0.25, 0.35]),
      },
      roll: -0.06,
      turn: -0.3,
    },
    {
      at: 0.75,
      pose: {
        ...back(0, 0, -0.05, 1.1),
        "spine.twist": 0.3,
        ...arms([0.4, 0.05], [0.3, 0.1], [1.2, 0.25]),
        ...legs([0.08, 0.05], [0.12, 0.12]),
      },
      turn: -0.1,
    },
    { at: 1.2, pose: stand },
  ],
};
// Clear of a car, to their left: down, off the ground with everything drawn up, one foot, the other, and a fist after it.
export const leapL: Act = {
  keys: [
    { at: 0, pose: stand },
    {
      at: 0.1,
      pose: {
        ...back(0.45, 0, -0.2, -0.5),
        ...arms([-0.4, -0.5], [0.4, 0.3], [0.5, 0.6]),
        ...legs([0.8, 0.7], [1.1, 1.0], [0.35, 0.3]),
      },
      roll: 0.12,
    },
    {
      at: 0.28,
      pose: {
        ...back(0.15, 0, 0.1, -0.7),
        ...arms([1.5, 1.7], [1.3, 0.9], [0.5, 0.7]),
        "leg.sideL": 0.45,
        "leg.sideR": 0.1,
        ...legs([0.7, 0.9], [0.9, 1.5], [-0.3, -0.4]),
      },
      roll: 0.3,
      up: 0.38,
    },
    {
      at: 0.46,
      pose: {
        ...back(0.4, 0, 0, -0.4),
        ...arms([0.6, 0.9], [1.4, 1.1], [0.4, 0.5]),
        "leg.sideL": 0.35,
        "leg.sideR": 0.25,
        ...legs([0.7, 0.45], [0.95, 1.2], [0.25, -0.3]),
      },
      roll: 0.12,
      up: 0.02,
    },
    {
      at: 0.72,
      pose: {
        ...back(0.35, 0, -0.1, -0.5),
        ...arms([0.4, 0.2], [1.2, 1.35], [0.5, 0.4]),
        "leg.sideL": 0.12,
        "leg.sideR": 0.4,
        ...legs([0.4, 0.15], [0.6, 0.4], [0.2, 0.1]),
      },
      roll: -0.06,
    },
    {
      at: 1.1,
      pose: {
        ...back(0.05, 0, 0, -0.95),
        "spine.twist": -0.4,
        ...arms([0.3, 1.9], [0.3, 0.35], [0.7, 0.9]),
        ...both("leg.side", 0.12),
        ...legs([0.1, 0.05], [0.15, 0.12]),
      },
    },
    {
      at: 1.3,
      pose: {
        ...back(0.08, 0, 0, -0.95),
        "spine.twist": -0.45,
        ...arms([0.3, 1.6], [0.3, 0.35], [0.7, 1.5]),
        ...both("leg.side", 0.12),
        ...legs([0.1, 0.05], [0.15, 0.12]),
      },
    },
    {
      at: 1.5,
      pose: {
        ...back(0.05, 0, 0, -0.95),
        "spine.twist": -0.4,
        ...arms([0.3, 1.9], [0.3, 0.35], [0.7, 0.9]),
        ...both("leg.side", 0.12),
        ...legs([0.1, 0.05], [0.15, 0.12]),
      },
    },
    { at: 2, pose: stand },
  ],
};
// The same the other way about.
const turnsOver = ["head.tilt", "head.turn", "hips.roll", "hips.sway"];
const over = ["hips.turn", "spine.side", "spine.twist", ...turnsOver];
export const mirrored = (act: Act): Act => ({
  ...act,
  keys: act.keys.map(({ at, pitch, pose, roll, turn, up }) => ({
    at,
    pitch: pitch ?? 0,
    pose: Object.fromEntries(
      Object.entries(pose).map(([name, value]) => [
        name.endsWith("L")
          ? `${name.slice(0, -1)}R`
          : name.endsWith("R")
            ? `${name.slice(0, -1)}L`
            : name,
        over.includes(name) ? -value : value,
      ]),
    ),
    roll: -(roll ?? 0),
    turn: -(turn ?? 0),
    up: up ?? 0,
  })),
});
