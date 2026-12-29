import {
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  type Scene,
} from "three";

import { questAt } from "../quest.ts";
import { isFrozen } from "../rules/freeze.ts";
import { openTo } from "../rules/places.ts";
import type { DayState } from "../rules/types.ts";
import type { Actor } from "./actor.ts";
import type { Subject } from "./camera.ts";
import { createDashView } from "./dash-view.ts";
import { hillAt } from "./hill.ts";
import { createRayView } from "./ray-view.ts";
import { standAt } from "./stand.ts";
import { createFarPeople, type Far } from "./far-people.ts";
import { gathered, type Mood } from "./fans.ts";
import { groundOf, hostOf, people, speakerOf } from "./speaker.ts";
import { createTownsfolk } from "./townsfolk.ts";
import { buildWallet } from "./wallet.ts";
import { softBox } from "./kit/matte.ts";

// The people at the island's places, near the hero: every hero who could join stands at their recruit spot (the cast's own bodies, so a
// Frost Run model shows there too), and Frost, Kiki, Scruff, the clerks and the hustlers wait at their talks and offers. Only those within
// sight are shown, each turned to face the hero, except one the freeze ray caught, who stands stock still in their ice. Miss Mirinda, at
// the Degen Dash's arch and desk, is the Dash's own (`dash-view.ts`); the freeze ray and its ice are the ray's (`ray-view.ts`).
const sight = 70;
// Over the head of everyone with something to say today, a speech bubble; over whoever the story wants next, a gold "!" instead.
const cream = new MeshBasicMaterial({ color: "#f4f8ff" });
const ink = new MeshBasicMaterial({ color: "#2a2f45" });
const gold = new MeshBasicMaterial({ color: "#ffd166" });
const blob = new SphereGeometry(1, 20, 14);
const dotShape = new SphereGeometry(0.035, 20, 14);
const barShape = softBox(0.1, 0.32, 0.1);
const knob = softBox(0.1, 0.1, 0.1);
function buildBubbles(): Group {
  const bubbles = new Group();
  bubbles.name = "bubbles";
  const speech = new Group();
  speech.name = "speech";
  const cloud = new Mesh(blob, cream);
  cloud.scale.set(0.3, 0.2, 0.06);
  speech.add(cloud);
  for (const x of [-0.11, 0, 0.11]) {
    const dot = new Mesh(dotShape, ink);
    dot.position.set(x, 0, 0.06);
    speech.add(dot);
  }
  const bang = new Group();
  bang.name = "bang";
  const bar = new Mesh(barShape, gold);
  bar.position.y = 0.12;
  const point = new Mesh(knob, gold);
  point.position.y = -0.14;
  bang.add(bar, point);
  bubbles.add(speech, bang);
  bubbles.position.y = 2.3;
  return bubbles;
}
// The places whose people are people (not a hero): drawn as real people near the hero (`townsfolk.ts`).
const humans = new Set(
  people.filter(({ kind }) => kind !== "recruit").map(({ id }) => id),
);
export function createPeople(
  scene: Scene,
  cast: readonly Actor[],
  forms: readonly Actor[],
) {
  const made = new Map<string, { readonly root: Group }>();
  const folk = createTownsfolk(scene);
  const farPeople = createFarPeople(scene);
  const dash = createDashView(scene);
  const ray = createRayView(scene, forms);
  const wallet = buildWallet();
  scene.add(wallet.root);
  const someone = (id: string): { readonly root: Group } => {
    const known = made.get(id);
    if (known !== undefined) return known;
    // Only their place and what is over their head: the person is drawn by `townsfolk.ts`, or `far-people.ts` further off.
    const root = new Group();
    root.name = id;
    root.add(buildBubbles());
    const actor = { root };
    made.set(id, actor);
    scene.add(actor.root);
    return actor;
  };
  return {
    hide(): void {
      for (const actor of made.values()) actor.root.visible = false;
      folk.hide();
      dash.hide();
      ray.hide();
      wallet.show(null, 0);
    },
    show(
      state: DayState,
      at: Subject,
      seconds: number,
      dt: number,
      mood: Mood = "loud",
    ): void {
      const speaking = speakerOf(state)?.id;
      // On the first morning Frost and those in front of him are as the crowd is.
      const riot = gathered(state, mood);
      const host = hostOf(state);
      dash.show(state, at, seconds, dt);
      ray.show(state, at, seconds);
      wallet.show(state, seconds);
      const goal = questAt(state);
      const claimed = folk.show(
        [
          ...(host === null
            ? []
            : [{ ...host, talking: state.talk !== null, y: at.y }]),
          ...riot,
          ...people.flatMap((spot) => {
            const { x, z } = standAt(spot);
            return humans.has(spot.id) &&
              !riot.some(({ id }) => id === spot.id) &&
              openTo(spot, state) &&
              !isFrozen(state, `person-${spot.id}`)
              ? [
                  {
                    id: spot.id,
                    talking: speaking === spot.id,
                    x,
                    y: groundOf(spot, x, z),
                    z,
                  },
                ]
              : [];
          }),
        ],
        at,
        seconds,
        dt,
      );
      const far: Far[] = [];
      people.forEach((spot) => {
        const { x, z } = standAt(spot);
        const near =
          Math.hypot(x - at.x, z - at.z) < sight && openTo(spot, state);
        const still = isFrozen(state, `person-${spot.id}`);
        const hero = spot.kind === "recruit" ? spot.hero : null;
        if (hero !== null) {
          const mate = cast[hero];
          const free = hero !== state.hero && !state.crew.includes(hero);
          if (mate === undefined || !near || !free) return;
          mate.root.visible = true;
          mate.root.position.set(x, hillAt(x, z), z);
          if (still) return;
          mate.root.rotation.y = Math.atan2(at.x - x, at.z - z);
          mate.move(0, seconds, dt, speaking === spot.id);
          return;
        }
        if (!near) {
          made.get(spot.id)?.root.position.set(0, -50, 0);
          return;
        }
        const actor = someone(spot.id);
        actor.root.visible = true;
        // Up on a floor of Haus De Savage, they stand on it.
        actor.root.position.set(x, groundOf(spot, x, z), z);
        // A person's place shows a real person: near the hero the whole of them, further off the same person made coarse.
        if (!claimed.has(spot.id))
          far.push({
            gap: Math.hypot(x - at.x, z - at.z),
            id: spot.id,
            still,
            talking: speaking === spot.id,
            turn: Math.atan2(at.x - x, at.z - z),
            x,
            y: groundOf(spot, x, z),
            z,
          });
        const bubbles = actor.root.getObjectByName("bubbles");
        const wanted =
          goal !== null && Math.hypot(goal.x - spot.x, goal.z - spot.z) < 60;
        if (bubbles !== undefined) {
          bubbles.visible = state.talk === null;
          bubbles.position.y = 2.3 + Math.sin(seconds * 3 + spot.x) * 0.05;
          bubbles.rotation.y = wanted ? seconds * 2 : 0;
          const [speech, bang] = bubbles.children;
          if (speech !== undefined) speech.visible = !wanted;
          if (bang !== undefined) bang.visible = wanted;
        }
        if (!still) actor.root.rotation.y = Math.atan2(at.x - x, at.z - z);
      });
      farPeople(far, seconds);
    },
  };
}
