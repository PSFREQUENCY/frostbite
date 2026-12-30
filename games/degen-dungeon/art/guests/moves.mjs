// The moves of a guest the game uses, sampled at a steady rate: the turn of every joint that moves, where the hips are, how fast the ground
// goes by under a foot that is down, and where in it the left foot falls.
import console from "node:console";

import { b64, mul, round, sample, spin } from "./numbers.mjs";

const moves = {
  Stand: 15,
  Walk: 20,
  Run: 24,
  Sprint: 24,
  Crouch: 12,
  CrouchWalk: 20,
  JumpFallLand: 15,
  Celebrate: 14,
  Swim: 14,
};

export function packMoves(root, order, bones) {
  const out = {};
  for (const [name, fps] of Object.entries(moves)) {
    const a = root.listAnimations().find((x) => x.getName() === name);
    const tracks = new Map();
    let seconds = 0;
    for (const c of a.listChannels()) {
      const n = c.getTargetNode();
      if (
        !order.includes(n) ||
        c.getTargetPath() === "weights" ||
        c.getTargetPath() === "scale"
      )
        continue;
      if (c.getTargetPath() === "translation" && n.getName() !== "pelvis")
        continue;
      const s = c.getSampler();
      const T = s.getInput().getArray();
      seconds = Math.max(seconds, T.at(-1));
      tracks.set(`${n.getName()}/${c.getTargetPath()}`, [
        T,
        s.getOutput().getArray(),
        c.getTargetPath() === "translation" ? 3 : 4,
      ]);
    }
    const frames = Math.max(2, Math.round(seconds * fps) + 1);
    const joints = [],
      turns = [],
      still = {};
    const poses = Array.from({ length: frames }, () => new Map());
    order.forEach((n, k) => {
      const track = tracks.get(`${n.getName()}/rotation`);
      if (!track) return;
      const list = Array.from({ length: frames }, (_, f) =>
        sample(...track, (f * seconds) / (frames - 1)),
      );
      list.forEach((q, f) => poses[f].set(k, q));
      const first = list[0];
      const moved = Math.max(
        ...list.map(
          (q) =>
            1 -
            Math.abs(
              q[0] * first[0] +
                q[1] * first[1] +
                q[2] * first[2] +
                q[3] * first[3],
            ),
        ),
      );
      if (moved < 4e-6) still[k] = first.map((v) => round(v, 1e4));
      else {
        joints.push(k);
        turns.push(list);
      }
    });
    const Q = new Int16Array(frames * joints.length * 4);
    for (let f = 0; f < frames; f += 1)
      joints.forEach((_, i) =>
        turns[i][f].forEach((v, c) => {
          Q[(f * joints.length + i) * 4 + c] = Math.round(v * 32767);
        }),
      );
    const hip = tracks.get("pelvis/translation");
    const H = Array.from({ length: frames }, (_, f) =>
      hip
        ? sample(...hip, (f * seconds) / (frames - 1))
        : bones[order.findIndex((n) => n.getName() === "pelvis")].at,
    );
    const HI = new Int16Array(frames * 3);
    H.forEach((v, f) =>
      v.forEach((x, i) => {
        HI[f * 3 + i] = Math.round(x * 10000);
      }),
    );
    // How fast the ground goes by under a foot that is down (metres a second).
    const foot = order.findIndex((n) => n.getName() === "ball_l");
    const track = [];
    for (let f = 0; f < frames; f += 1) {
      const chain = [];
      for (let k = foot; k >= 0; k = bones[k].parent) chain.unshift(k);
      let q = [0, 0, 0, 1],
        p = [0, 0, 0];
      for (const k of chain) {
        const t = bones[k].name === "pelvis" ? H[f] : bones[k].at;
        p = spin(q, t).map((x, i) => x + p[i]);
        q = mul(q, poses[f].get(k) ?? bones[k].turn);
      }
      track.push(p);
    }
    const low = Math.min(...track.map((p) => p[1]));
    const speeds = track
      .slice(1)
      .map((p, f) => [
        ((track[f][2] - p[2]) * (frames - 1)) / seconds,
        (p[1] + track[f][1]) / 2 - low,
      ])
      .filter(([, h]) => h < 0.03)
      .map(([s]) => s)
      .sort((x, y) => x - y);
    const reach = track.slice(0, -1).map((p) => p[2]);
    const beat = round(reach.indexOf(Math.max(...reach)) / (frames - 1), 1000);
    out[name] = {
      beat,
      seconds: round(seconds, 1e4),
      frames,
      joints,
      still,
      turns: b64(Q),
      hip: b64(HI),
      pace: round(speeds[Math.floor(speeds.length / 2)] ?? 0, 100),
    };
    console.log(
      name,
      seconds.toFixed(2),
      frames,
      joints.length,
      "pace",
      out[name].pace,
      "beat",
      beat,
    );
  }
  return out;
}
