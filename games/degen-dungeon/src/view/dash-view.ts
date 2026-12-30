import { type Scene, Vector3 } from "three";

import { dashArch } from "../rules/course.ts";
import type { DayState } from "../rules/types.ts";
import type { Subject } from "./camera.ts";
import { metres } from "./city.ts";
import { buildCourse } from "./dash-course.ts";
import { buildDashRoute } from "./dash-route.ts";
import { hostAt, hosting } from "./hostess.ts";
import { buildParade, paradeOn } from "./parade.ts";
import { buildZuri } from "./zuri.ts";

// The Degen Dash in the city: its course (`dash-course.ts`), a champion's parade (`parade.ts`), and Miss Mirinda herself: beside her arch,
// at her desk while a run is on (until its question is answered), or walking up to a hero with a ticket from down the street they came
// along, and waiting beside them. She walks at a stroll, faces whoever she is talking to, and is shown only near the hero.
const sight = 70;
const stroll = 2.2;

export interface DashView {
  hide(): void;
  show(state: DayState, at: Subject, seconds: number, dt: number): void;
}

export function createDashView(scene: Scene): DashView {
  const course = buildCourse();
  const parade = buildParade();
  const zuri = buildZuri();
  const route = buildDashRoute();
  scene.add(course.root, parade.root, zuri.root, route.root);
  let x = metres(dashArch.x);
  let z = metres(dashArch.z);
  let waiting = "";
  const guest = new Vector3();
  return {
    hide() {
      course.root.visible = false;
      parade.root.visible = false;
      zuri.root.visible = false;
      route.show(0, 0);
    },
    show(state, at, seconds, dt) {
      course.root.visible = true;
      course.show(state, seconds);
      parade.show(state, at, seconds);
      route.show(state.dash, seconds, at);
      const goal = hostAt(state);
      const key =
        state.zuri === null
          ? ""
          : `${String(state.zuri.x)},${String(state.zuri.z)}`;
      if (key !== waiting && key !== "" && goal !== null) {
        // A new walk-up: she sets off from a few metres back along the way the hero came.
        x = goal.x - Math.cos(at.heading) * 7;
        z = goal.z - Math.sin(at.heading) * 7;
      }
      waiting = key;
      zuri.root.visible =
        goal !== null && Math.hypot(x - at.x, z - at.z) < sight;
      if (goal === null) return;
      const gap = Math.hypot(goal.x - x, goal.z - z);
      if (gap > 40) {
        x = goal.x;
        z = goal.z;
      }
      const walking = gap > 0.05 && gap <= 40;
      if (walking) {
        const step = Math.min(gap, stroll * dt);
        x += ((goal.x - x) / gap) * step;
        z += ((goal.z - z) / gap) * step;
      }
      zuri.root.position.set(x, 0, z);
      zuri.root.rotation.y = walking
        ? Math.atan2(goal.x - x, goal.z - z)
        : Math.atan2(at.x - x, at.z - z);
      const talking = hosting(state.talk) || paradeOn(state);
      if (zuri.root.visible)
        zuri.pose(walking ? 7 : 0, seconds, {
          guest: guest.set(at.x, at.y + 1.5, at.z),
          talking,
        });
    },
  };
}
