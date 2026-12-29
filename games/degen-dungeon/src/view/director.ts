import { PointLight } from "three";

import type { DayState } from "../rules/types.ts";
import type { ClipKind } from "../script/clips.ts";
import { isScene, shotAt } from "../script/scenes.ts";
import { heightOf } from "./actor.ts";
import type { Pose, Subject, Vec } from "./camera.ts";
import { clipPose } from "./clips.ts";
import { speeching } from "./fans.ts";
import { asFar, type Fix, fixed, fixFor, type Moment } from "./framing.ts";
import { lens } from "./lens.ts";
import { speaking } from "./scene-moves.ts";
import { movePose, scenePose, staged, subjectOf } from "./scenes.ts";
import { type Body, type Solid, solidsOf } from "./sight.ts";
import { beatNear, peopleNear, speakerOf, thingsNear } from "./speaker.ts";
import { talkMoment, talkShotAt, type TalkShot } from "./talk-shots.ts";

// Who points the camera when it is not the player: the story's scenes, the clips and the talks, each shot found a place with a clear view
// (`framing.ts`) once, as it begins, and kept to it. The shot being taken is known to the whole street (`lens.ts`), which keeps out of it.
export interface Director {
  // The film light: soft and warm, from beside the camera onto the face a shot is on, however dark it is where they stand.
  readonly light: PointLight;
  // The pose for this moment, or null when the camera is the player's own.
  shoot(
    real: DayState,
    // As it is drawn, and the hero as drawn in it.
    state: DayState,
    hero: Subject,
    clip: { readonly kind: ClipKind; readonly part: number } | null,
    seconds: number,
  ): Pose | null;
}

export function createDirector(): Director {
  let key = "";
  let fix: Fix = { lift: 0, near: 1, turn: 0 };
  let talk = { began: 0, with: "" };
  let far = 1;
  let swing = 0;
  let tight = "";
  const light = new PointLight("#fff1dc", 0, 9, 1.6);
  light.name = "film-light";
  const lit = (): void => {
    const { shot } = lens;
    light.intensity = 0;
    if (shot === null) return;
    const { face, from } = shot;
    const [dx, dz] = [from[0] - face[0], from[2] - face[2]];
    const away = Math.hypot(dx, dz);
    if (away > 7 || away < 0.1) return;
    // A little to one side and above the lens, two metres off the face at most.
    const near = Math.min(2, away) / away;
    light.position.set(
      face[0] + (dx - dz * 0.55) * near,
      Math.max(from[1], face[1]) + 0.55,
      face[2] + (dz + dx * 0.55) * near,
    );
    light.intensity = 7;
  };
  // Everyone standing about, but whoever the shot is on.
  const others = (state: DayState, hero: Subject, face: Vec): Body[] =>
    [
      ...peopleNear(state, face[0], face[2]).map(({ x, z }) => ({
        high: 1.95,
        r: 0.36,
        x,
        z,
      })),
      // What the story's next beat is about, and whoever waits by it (`beat-scenes.ts`).
      ...beatNear(state, face[0], face[2]),
      // What stands at the places to be used: a tap, a cart of parcels, a stall.
      ...thingsNear(state, face[0], face[2]).map(({ x, z }) => ({
        high: 1.5,
        r: 0.5,
        x,
        z,
      })),
      ...(state.thief === null
        ? []
        : [
            {
              high: 1.9,
              r: 0.36,
              x: state.thief.x / 100,
              z: state.thief.z / 100,
            },
          ]),
      { high: heightOf(state.hero), r: 0.36, x: hero.x, z: hero.z },
    ].filter(({ x, z }) => Math.hypot(x - face[0], z - face[2]) > 0.5);
  // A shot: fixed as it begins, by a few moments of it.
  const take = (
    name: string,
    now: Moment & { readonly pose: Pose },
    moments: () => readonly Moment[],
    solid: () => Solid,
    bodies: () => readonly Body[],
  ): Pose => {
    if (name !== key) {
      key = name;
      fix = fixFor(moments(), solid(), bodies());
    }
    const pose = fixed(now.pose, now.face, fix);
    lens.shot = { face: now.face, from: pose.from };
    return pose;
  };
  const moment = ({
    face,
    pose,
  }: {
    readonly face: Vec;
    readonly pose: Pose;
  }) => ({ face, from: pose.from, pose });
  const shoot: Director["shoot"] = (real, state, hero, clip, seconds) => {
    if (clip !== null && isScene(clip.kind)) {
      const { kind } = clip;
      const { index, part } = shotAt(kind, clip.part);
      const now = moment(scenePose(state, hero, kind, clip.part));
      // The same shot at its start, its middle and its end, with everyone where they will be by then.
      const step = 0.0001;
      const moments = (): readonly Moment[] => {
        const all = [];
        for (let k = 0; k <= 60; k += 1) {
          const at = shotAt(kind, k / 60);
          if (at.index !== index) continue;
          const then = staged(real, kind, k / 60);
          const there = {
            ...hero,
            x: hero.x + (then.x - state.x) / 100,
            z: hero.z + (then.z - state.z) / 100,
          };
          all.push(
            moment(scenePose(then, there, kind, Math.min(1, k / 60 + step))),
          );
        }
        return [all[0], all[Math.floor(all.length / 2)], all.at(-1)].flatMap(
          (one) => one ?? [],
        );
      };
      void part;
      return take(
        `${kind}/${String(index)}`,
        now,
        moments,
        () => solidsOf(state),
        () => others(state, hero, now.face),
      );
    }
    if (clip !== null && !isScene(clip.kind)) {
      const { kind } = clip;
      if (kind === "show") {
        key = kind;
        return clipPose(kind, hero, clip.part);
      }
      const tall = heightOf(state.hero);
      const swung = (part: number, by: number): Pose =>
        clipPose(kind, { ...hero, heading: hero.heading + by }, part, tall);
      // Round the hero as far out as there is room for, in at once and out again gently.
      const face: Vec = [hero.x, hero.y + tall * 0.82, hero.z];
      const solid = solidsOf(state);
      const bodies = others(state, hero, face);
      const apart = (a: Vec): number =>
        Math.hypot(a[0] - face[0], a[1] - face[1], a[2] - face[2]);
      const roomAt = ({ from }: Pose): number =>
        apart(asFar(face, from, solid, bodies)) / Math.max(0.01, apart(from));
      // It begins where there is most room for the whole of it.
      const began = key !== kind;
      if (began) {
        key = kind;
        const room = (by: number): number =>
          Math.min(...[0, 0.3, 0.6, 1].map((part) => roomAt(swung(part, by)))) -
          Math.abs(by) * 0.03;
        swing =
          kind === "sky"
            ? 0
            : [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1, Math.PI].reduce((a, b) =>
                room(b) > room(a) + 0.01 ? b : a,
              );
      }
      const pose = swung(clip.part, swing);
      const room = roomAt(pose);
      far = began ? room : Math.min(room, far + 0.012);
      const from: Vec = [
        face[0] + (pose.from[0] - face[0]) * far,
        face[1] + (pose.from[1] - face[1]) * far,
        face[2] + (pose.from[2] - face[2]) * far,
      ];
      lens.shot = { face, from };
      // The nearer it has to be, the more it looks them in the face.
      const [x, y, z] = pose.look;
      const near = kind === "sky" ? 0 : 1 - far;
      return { ...pose, from, look: [x, y + (face[1] - y) * near, z] };
    }
    if (state.talk === null || state.ended) {
      key = "";
      talk = { began: seconds, with: "" };
      lens.shot = null;
      return null;
    }
    const speaker = speakerOf(state);
    const who = speaker?.id ?? state.talk;
    if (talk.with !== who || seconds < talk.began)
      talk = { began: seconds, with: who };
    const since = seconds - talk.began;
    if (speeching(state)) {
      const all = speaking.reduce((sum, [lasts]) => sum + lasts, 0);
      let left = since % all;
      for (const [k, [lasts, move]] of speaking.entries()) {
        if (left >= lasts) {
          left -= lasts;
          continue;
        }
        const on = subjectOf(state, hero, move.on, "speech");
        const at = (part: number) =>
          moment(movePose(move, on, part, heightOf(state.hero)));
        const now = at(left / lasts);
        return take(
          `speaking/${String(k)}/${String(Math.floor(since / all))}`,
          now,
          () => [at(0), at(1)],
          () => solidsOf(state),
          () => others(state, hero, now.face),
        );
      }
    }
    const shot = talkShotAt(speaker !== null, since);
    const film = (kind: TalkShot): Pose => {
      const at = (part: number) =>
        moment(talkMoment(kind, hero, heightOf(state.hero), speaker, part));
      const now = at(shot.part);
      return take(
        `${who}/${kind}/${String(shot.index)}`,
        now,
        () => [at(0), at(1)],
        () => solidsOf(state),
        () =>
          others(state, hero, now.face).filter(
            // Over the hero's shoulder, their shoulder is meant to be there.
            ({ x, z }) =>
              kind !== "over" || Math.hypot(x - hero.x, z - hero.z) > 0.1,
          ),
      );
    };
    // The two of them together only where there is room for both in the picture.
    if (shot.kind !== "two" || tight === who)
      return film(shot.kind === "two" ? "over" : shot.kind);
    const both = film("two");
    if (fix.near >= 0.8) return both;
    tight = who;
    return film("over");
  };
  return {
    light,
    shoot(...now) {
      const pose = shoot(...now);
      lit();
      return pose;
    },
  };
}
