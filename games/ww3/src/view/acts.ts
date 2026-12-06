import { climbTicks, ladderClimbTicks, doorTicks, tauntTicks, tieUpTicks } from "../rules/constants.ts";
import { step } from "../rules/geometry.ts";
import { kindAt, kindNames } from "../rules/kinds.ts";
import { climbOf, mode, type MatchState, type Wrestler } from "../rules/match/types.ts";
import type { Act } from "./body/animate.ts";

// What each wrestler is doing, as the view shows it: the rules' mode and timer turned into a pose (or two poses and how far between
// them), how they move, and where they are, including the arcs the rules do not keep (a suplex over the top, a dive from the top rope,
// a climb up the ladder). `frac` is how far through the current tick the frame falls, so timers run smoothly between ticks.

export interface Shown {
  readonly act: Act;
  readonly x: number;
  readonly z: number;
  readonly face: number;
  readonly lift: number;
}

// The angle (about y, radians) a body faces for one of the rules' eight directions; the body's own front is +z.
export function yawOf(direction: number): number {
  const [sx, sz] = step(direction);
  return Math.atan2(sx, sz);
}

const ease = (t: number): number => t * t * (3 - 2 * t);
const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));

// How each throw flies: how high the one thrown goes (metres), how they tumble (radians, backward), and the poses of the thrower.
interface Flight {
  readonly peak: number;
  readonly spin: number;
  readonly lift: string;
  readonly land: string;
  readonly face: -1 | 1;
}
const flights: Readonly<Record<string, Flight>> = {
  armdrag: { face: 1, land: "grapple", lift: "tie", peak: 0.9, spin: Math.PI * 1.5 },
  backbreaker: { face: 1, land: "kneel", lift: "lift", peak: 1.2, spin: Math.PI / 2 },
  belly: { face: 1, land: "arch", lift: "lift", peak: 1.6, spin: Math.PI },
  chokeslam: { face: 1, land: "slamDown", lift: "liftHigh", peak: 1.9, spin: Math.PI / 2 },
  cutter: { face: -1, land: "fallBack", lift: "headlock", peak: 0.5, spin: -Math.PI / 2 },
  ddt: { face: -1, land: "fallBack", lift: "headlock", peak: 0.6, spin: -Math.PI / 2 },
  driver: { face: 1, land: "sitOut", lift: "shoulders", peak: 1.9, spin: Math.PI },
  neckbreaker: { face: 1, land: "fallBack", lift: "headlock", peak: 0.5, spin: Math.PI / 2 },
  powerbomb: { face: 1, land: "sitOut", lift: "shoulders", peak: 2.0, spin: Math.PI / 2 },
  rana: { face: 1, land: "tuck", lift: "tie", peak: 1.2, spin: Math.PI * 1.5 },
  slam: { face: 1, land: "slamDown", lift: "lift", peak: 1.6, spin: Math.PI / 2 },
  snapmare: { face: 1, land: "grapple", lift: "headlock", peak: 0.7, spin: Math.PI * 1.5 },
  spinebuster: { face: 1, land: "slamDown", lift: "lift", peak: 1.0, spin: Math.PI / 2 },
  suplex: { face: 1, land: "arch", lift: "lift", peak: 1.7, spin: Math.PI },
};
const plainFlight: Flight = { face: 1, land: "slamDown", lift: "lift", peak: 1.2, spin: Math.PI / 2 };

// A strike's two poses (wind-up, contact).
const strikes: Readonly<Record<string, readonly [string, string]>> = {
  chop: ["chopWind", "chopHit"],
  flurry: ["punchWind", "punchHit"],
  forearm: ["punchWind", "punchHit"],
  headbutt: ["headWind", "headHit"],
  jab: ["punchWind", "punchHit"],
  knee: ["kickWind", "kneeHit"],
  stomp: ["kickWind", "stompHit"],
  superkick: ["kickWind", "kickHit"],
};
const runs: Readonly<Record<string, string>> = { crossbody: "spread", lariat: "lariat", shoulder: "shoulder", spear: "spear" };
const dives: Readonly<Record<string, string>> = {
  dropkick: "dropkick",
  elbowdrop: "elbowDrop",
  legdrop: "legDrop",
  moonsault: "tuck",
  splash: "spread",
};
const holds: Readonly<Record<string, readonly [string, number, number]>> = {
  armbar: ["armbar", 1, 1],
  bearhug: ["bearhug", 0, 0],
  clutch: ["sleeper", 0, 0],
  crab: ["crab", 0, -1],
  lock: ["armbar", 1, 1],
  sleeper: ["sleeper", 0, 0],
};

const nameOf = (kind: number): string => kindNames[kind] ?? "";
const metres = (mm: number): number => mm / 1_000;

export function shownOf(match: MatchState, index: number, frac: number, seed: number): Shown {
  const self = match.wrestlers[index];
  if (self === undefined) return { act: { pose: "stand" }, face: 0, lift: 0, x: 0, z: 0 };
  const other = self.other >= 0 ? match.wrestlers[self.other] : undefined;
  const here = { face: self.face, lift: 0, x: metres(self.x), z: metres(self.z) };
  const kind = self.move >= 0 ? kindAt(self.move) : null;
  const elapsed = (length: number): number => clamp01((length - self.timer + frac) / Math.max(1, length));
  switch (self.mode) {
    case mode.strike: {
      const name = nameOf(self.move);
      const length = kind?.length ?? 16;
      const p = elapsed(length);
      const contact = (kind?.impact ?? 6) / length;
      if (kind?.category === "run") {
        const at = p < contact * 3 ? 0 : clamp01((p - contact * 3) / 0.3);
        return { ...here, act: { carry: false, gait: 2, mix: at, next: runs[name] ?? "lariat", pose: "stance", snap: 2.5, stride: p * 14 } };
      }
      const [wind, hit] = strikes[name] ?? ["punchWind", "punchHit"];
      const flurry = name === "flurry" ? Math.floor(p * 6) % 2 : 0;
      const mix = p < contact ? ease(p / contact) : 1 - clamp01((p - contact) / (1 - contact)) * 0.9;
      const pose = p < contact ? wind : hit;
      return { ...here, act: { mix: p < contact ? mix : 1 - mix, next: p < contact ? hit : "stance", pose: flurry === 1 ? "punchWind" : pose, snap: 3 } };
    }
    case mode.tieLead:
    case mode.tieHeld:
      return { ...here, act: { mix: elapsed(tieUpTicks), next: "grapple", pose: "tie", snap: 2 } };
    case mode.toss: {
      const flight = flights[nameOf(self.move)] ?? plainFlight;
      const p = elapsed(kind?.length ?? 30);
      return { ...here, act: { mix: ease(clamp01((p - 0.25) / 0.6)), next: flight.land, pose: flight.lift, snap: 2.2 } };
    }
    case mode.tossed: {
      const thrower = other ?? self;
      const tossKind = thrower.move >= 0 ? kindAt(thrower.move) : null;
      const flight = flights[nameOf(thrower.move)] ?? plainFlight;
      const p = elapsed(tossKind?.length ?? 30);
      const lift = flight.peak * Math.sin(Math.PI * clamp01(p * 1.25));
      const fromX = metres(thrower.x) + metres(step(thrower.face)[0]) * 0.75;
      const fromZ = metres(thrower.z) + metres(step(thrower.face)[1]) * 0.75;
      const e = ease(p);
      return {
        face: thrower.face + 4,
        lift: Math.max(0, lift),
        x: fromX + (here.x - fromX) * e,
        z: fromZ + (here.z - fromZ) * e,
        act: { lie: 0, mix: e, next: "lying", pose: "flail", snap: 2.4, spin: flight.spin * ease(clamp01(p * 1.15)) * flight.face },
      };
    }
    case mode.down:
    case mode.out:
      return { ...here, act: { lie: 1, pose: "lying", snap: 1.2 } };
    case mode.rising: {
      const p = elapsed(18);
      return { ...here, act: { lie: p < 0.35 ? 1 - p / 0.35 : 0, mix: p, next: "crouchUp", pose: "kneel", snap: 2 } };
    }
    case mode.stagger:
      return { ...here, act: { mix: Math.sin(frac + self.timer * 0.4) * 0.5 + 0.5, next: "stance", pose: "stagger", snap: 2.5 } };
    case mode.pinning:
      return { ...here, act: { pose: "cover", snap: 2 } };
    case mode.pinned:
      return { ...here, act: { lie: 1, mix: self.escape > 0 ? 0.8 : 0, next: "kickout", pose: "lying", snap: 2 } };
    case mode.holding: {
      const [pose] = holds[nameOf(self.move)] ?? ["crab", 0, -1];
      return { ...here, act: { mix: Math.sin((self.timer + frac) * 0.35) * 0.15 + 0.15, next: "stance", pose, snap: 1.6 } };
    }
    case mode.held: {
      const holder = other ?? self;
      const [, standing, lying] = holds[nameOf(holder.move)] ?? ["crab", 0, -1];
      if (lying !== 0 || standing !== 0) return { ...here, act: { lie: lying === 0 ? 1 : lying, mix: 0.5, next: "struggle", pose: "lying", snap: 1.6 } };
      return { ...here, act: { mix: Math.sin((self.timer + frac) * 0.5) * 0.5 + 0.5, next: "stagger", pose: "struggle", snap: 2 } };
    }
    case mode.climb: {
      const ticks = self.climbing === climbOf.ladder ? ladderClimbTicks : self.climbing === climbOf.door ? doorTicks : climbTicks;
      const p = elapsed(ticks);
      const top = self.climbing === climbOf.ladder ? 2.3 : self.climbing === climbOf.door ? 2.5 : 1.05;
      const rung = Math.floor(p * (self.climbing === climbOf.corner ? 3 : 8)) % 2;
      return { ...here, lift: top * ease(p), act: { lie: 0, mix: p > 0.95 ? 1 : 0, next: "perch", pose: rung === 0 ? "climbA" : "climbB", snap: 2.5 } };
    }
    case mode.dive: {
      const name = nameOf(self.dive);
      const length = kindAt(self.dive).length;
      const p = elapsed(length);
      const fromTop = name !== "dropkick";
      const start = fromTop ? 1.1 : 0;
      const lift = start * (1 - p) + (fromTop ? 0.9 : 0.6) * Math.sin(Math.PI * p);
      const tx = metres(self.tx);
      const tz = metres(self.tz);
      return {
        face: self.face,
        lift: Math.max(0, lift),
        x: here.x + (tx - here.x) * ease(p),
        z: here.z + (tz - here.z) * ease(p),
        act: { lie: p > 0.8 && name !== "dropkick" ? -1 : 0, pose: dives[name] ?? "spread", snap: 3, spin: name === "moonsault" ? Math.PI * 2 * ease(p) : 0 },
      };
    }
    case mode.taunt: {
      const p = elapsed(tauntTicks);
      const pose = ["flex", "point", "shout"][seed % 3] ?? "flex";
      return { ...here, act: { carry: true, mix: p > 0.8 ? (p - 0.8) * 5 : 0, next: "stance", pose, snap: 2 } };
    }
    case mode.celebrate: {
      const hop = Math.abs(Math.sin((match.tick + frac) * 0.2)) * 0.12;
      return { ...here, lift: hop, act: { carry: true, pose: seed % 2 === 0 ? "cheer" : "belt", snap: 2 } };
    }
    case mode.whipped:
      return { ...here, act: { gait: 2, pose: "stagger", stride: (match.tick + frac) * 0.55 } };
    default:
      return { ...here, act: { pose: self.running ? "stance" : "stance", snap: 1.4 } };
  }
}

// A wrestler's stance when not doing anything: a fighter's crouch while the match is on, standing at ease before the bell.
export const idleIn = (match: MatchState): string => (match.tick > 0 ? "stance" : "stand");
export const isLying = (w: Wrestler): boolean => w.mode === mode.down || w.mode === mode.pinned || w.mode === mode.out;
