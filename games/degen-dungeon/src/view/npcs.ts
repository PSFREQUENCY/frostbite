import {
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  type Scene,
} from "three";

import { questAt } from "../quest.ts";
import { aboardFloor } from "../rules/constants.ts";
import { flatPlaces, inFlat } from "../rules/flats.ts";
import { isFrozen } from "../rules/freeze.ts";
import { openTo, spots, type Spot } from "../rules/places.ts";
import type { DayState } from "../rules/types.ts";
import type { Actor } from "./actor.ts";
import type { Subject } from "./camera.ts";
import { createDashView } from "./dash-view.ts";
import { floorHeight } from "./floors.ts";
import { hillAt } from "./hill.ts";
import { createRayView } from "./ray-view.ts";
import { standAt } from "./stand.ts";
import { createFarPeople, type Far } from "./far-people.ts";
import { createTownsfolk, type Candidate } from "./townsfolk.ts";
import { buildWallet } from "./wallet.ts";
import { softBox } from "./kit/matte.ts";

// The people at the island's places, near the hero: every hero who could join stands at their recruit spot (the cast's own bodies, so a
// Frost Run model shows there too), and Frost, Kiki, Scruff, the clerks and the hustlers wait at their talks and offers. Only those within
// sight are shown, each turned to face the hero, except one the freeze ray caught, who stands stock still in their ice. Miss Mirinda, at
// the Degen Dash's arch and desk, is the Dash's own (`dash-view.ts`); the freeze ray and its ice are the ray's (`ray-view.ts`).
const sight = 70;
const people = spots.filter(
  (spot) =>
    (spot.kind === "offer" ||
      spot.kind === "talk" ||
      spot.kind === "recruit" ||
      spot.kind === "fence" ||
      spot.kind === "gig") &&
    !spot.id.startsWith("till-") &&
    !spot.id.startsWith("haus-lift-") &&
    // The visitors aboard a saucer are its own (`saucer-deck.ts`).
    spot.floor !== aboardFloor &&
    spot.id !== "dash" &&
    spot.id !== "dash-desk" &&
    spot.id !== "wallet" &&
    spot.id !== "partner" &&
    spot.id !== "dog" &&
    spot.id !== "vr-stream" &&
    ![
      "cave-mouth",
      "cave-out",
      "bazaar-stairs",
      "bazaar-up",
      "emitter",
      "haus-home",
      "haus-garden",
      "haus-pool",
      "dh-drop-3",
    ].includes(spot.id),
);
// Up on a floor (Haus De Savage, ADOR's gallery, a saucer's deck) they stand on it; on the street, on the ground.
const groundOf = (spot: Spot, x: number, z: number): number =>
  (spot.floor ?? 0) > 0 ? floorHeight(spot.floor ?? 0) : hillAt(x, z);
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
// Whoever is at home in the flat the hero has climbed into.
const hostOf = (state: DayState, y: number): Candidate[] => {
  const { flat } = state;
  if (flat === null || flat.home === "empty") return [];
  const [u, w] = flatPlaces.host[flat.home];
  const { x, z } = inFlat(flat, u, w);
  const talking = state.talk !== null;
  return [{ id: `host-${flat.id}`, talking, x: x / 100, y, z: z / 100 }];
};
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
    show(state: DayState, at: Subject, seconds: number, dt: number): void {
      dash.show(state, at, seconds, dt);
      ray.show(state, at, seconds);
      wallet.show(state, seconds);
      const goal = questAt(state);
      const claimed = folk.show(
        [
          ...hostOf(state, at.y),
          ...people.flatMap((spot) => {
            const { x, z } = standAt(spot);
            return humans.has(spot.id) &&
              openTo(spot, state) &&
              !isFrozen(state, `person-${spot.id}`)
              ? [
                  {
                    id: spot.id,
                    talking: state.talk === spot.id,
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
          mate.move(0, seconds, dt, state.talk === spot.id);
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
            talking: state.talk === spot.id,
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
