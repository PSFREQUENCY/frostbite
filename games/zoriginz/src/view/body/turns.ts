import { joints } from "./joints.ts";
import { poses, type PoseName, type Turns } from "./poses.ts";

// Poses spread over the whole skeleton: for each joint, three turns in radians and whether the pose holds that joint at all.
export interface Spread {
  readonly alt: Float32Array | null;
  readonly held: Uint8Array;
  readonly main: Float32Array;
}

const deg = Math.PI / 180;
const indexOf = new Map(joints.map((spec, index) => [spec.name, index]));

export function spread(
  turns: Turns,
  into: Float32Array,
  held?: Uint8Array,
): void {
  for (const [name, [x, y, z]] of Object.entries(turns)) {
    const both = name.endsWith("X");
    const base = both ? name.slice(0, -1) : name.replace(/\.[LR]$/, "");
    const sides = both
      ? ["L", "R"]
      : name.endsWith(".L")
        ? ["L"]
        : name.endsWith(".R")
          ? ["R"]
          : [""];
    for (const side of sides) {
      const index = indexOf.get(`${base}${side}`);
      if (index === undefined) continue;
      const mirror = side === "R" ? -1 : 1;
      into.set([x * deg, y * deg * mirror, z * deg * mirror], index * 3);
      if (held !== undefined) held[index] = 1;
    }
  }
}

const spreads = new Map<PoseName, Spread>();

export function spreadOf(name: PoseName): Spread {
  const kept = spreads.get(name);
  if (kept !== undefined) return kept;
  const pose = poses[name];
  const held = new Uint8Array(joints.length);
  const main = new Float32Array(joints.length * 3);
  spread(pose.turns, main, held);
  let alt: Float32Array | null = null;
  if (pose.alt !== undefined) {
    alt = main.slice();
    spread(pose.alt, alt, held);
  }
  const made = { alt, held, main };
  spreads.set(name, made);
  return made;
}
