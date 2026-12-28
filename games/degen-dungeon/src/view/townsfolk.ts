import { Vector3, type Scene } from "three";

import { buildCharacter, type Character } from "./people/body/character.ts";
import type { Expression } from "./people/body/face.ts";
import type { MoveName } from "./people/body/moves.ts";
import { picturesRead } from "./people/body/people.ts";
import { clock } from "./people/matter.ts";
import { personIds, type PersonId } from "./people/town.ts";

// Nakasato's townspeople up close (`people/`): the clerks, hustlers and people at the island's talks nearest the hero are drawn as real
// people, modelled, dressed and moving from recordings of real movement, instead of the city's simple figures, which stand in for them
// further off (`npcs.ts`). Each place has a person of its own (Rosa is the Rosa of ADOR's door); at most one of each is drawn at a time.
// They turn to the hero and look them in the eye, wave as the hero comes up, talk with their lips while their talk is up, and, left
// alone, get up to something: a laugh, a shrug, a peek, a yawn. Nothing here feeds the rules.
export interface Candidate {
  readonly id: string;
  readonly talking: boolean;
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
export interface Townsfolk {
  // Draws the nearest of the candidates as people and says which places they stand at.
  show(
    candidates: readonly Candidate[],
    hero: { readonly x: number; readonly y: number; readonly z: number },
    seconds: number,
    dt: number,
  ): ReadonlySet<string>;
  hide(): void;
}

// How near the hero a person is drawn, in metres, and how long they are left alone before getting up to something.
export const closeBy = 22;
const aloneAfter = 4;
const antics: readonly MoveName[] = ["laugh", "shrug", "peek", "yawn"];
const waves: Readonly<Record<PersonId, MoveName>> = {
  ama: "waveEasy",
  dayo: "waveLight",
  kojo: "waveSteady",
  rosa: "waveGlad",
};
const hashOf = (text: string): number =>
  [...text].reduce(
    (sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) >>> 0,
    7,
  );
// Whose place it is: Rosa's own, and everybody else's by the place's name among the other three.
export const personAt = (id: string): PersonId =>
  id === "rosa"
    ? "rosa"
    : ((["ama", "dayo", "kojo"] as const)[hashOf(id) % 3] ?? "ama");

interface Placed {
  readonly person: Character;
  at: string | null;
  // When they came, when they were last spoken to or moved, and what they are doing for it.
  since: number;
  doing: { readonly name: MoveName; readonly until: number } | null;
}

export function createTownsfolk(
  scene: Scene,
  quality: { readonly detail: number; readonly hair: number } = {
    detail: 1,
    hair: 0.45,
  },
): Townsfolk {
  const placed = new Map<PersonId, Placed>();
  let ready = false;
  void picturesRead().then(() => {
    ready = true;
  });
  const tone = { value: 1 };
  const look = new Vector3();
  const made = (id: PersonId): Placed => {
    const known = placed.get(id);
    if (known !== undefined) return known;
    const person = buildCharacter(id, {
      detail: quality.detail,
      hairAmount: quality.hair,
      tone,
    });
    person.root.visible = false;
    scene.add(person.root);
    const one: Placed = { at: null, doing: null, person, since: 0 };
    placed.set(id, one);
    return one;
  };
  let builtThisFrame = false;
  return {
    hide() {
      for (const one of placed.values()) {
        one.person.root.visible = false;
        one.at = null;
      }
    },
    show(candidates, hero, seconds, dt) {
      clock.value = seconds;
      builtThisFrame = false;
      const claimed = new Set<string>();
      const chosen = new Map<PersonId, Candidate>();
      if (ready)
        for (const each of [...candidates]
          .map((candidate) => ({
            candidate,
            gap: Math.hypot(candidate.x - hero.x, candidate.z - hero.z),
          }))
          .filter(({ gap }) => gap < closeBy)
          .sort((a, b) => a.gap - b.gap)) {
          const id = personAt(each.candidate.id);
          if (chosen.has(id)) continue;
          // One new person is built a frame, so a street full of them never stalls the picture.
          if (!placed.has(id)) {
            if (builtThisFrame) continue;
            builtThisFrame = true;
          }
          chosen.set(id, each.candidate);
        }
      for (const id of personIds) {
        const spot = chosen.get(id);
        const one = spot === undefined ? placed.get(id) : made(id);
        if (one === undefined) continue;
        one.person.root.visible = spot !== undefined;
        if (spot === undefined) {
          one.at = null;
          continue;
        }
        claimed.add(spot.id);
        if (one.at !== spot.id) {
          // Come up to: a wave hello.
          one.at = spot.id;
          one.since = seconds;
          one.doing = { name: waves[id], until: seconds + 2.6 };
        }
        if (spot.talking) one.since = seconds;
        if (one.doing !== null && seconds > one.doing.until) one.doing = null;
        if (
          one.doing === null &&
          !spot.talking &&
          seconds - one.since > aloneAfter
        ) {
          one.doing = {
            name:
              antics[
                hashOf(`${spot.id}${String(Math.floor(seconds))}`) %
                  antics.length
              ] ?? "shrug",
            until: seconds + 3,
          };
          one.since = seconds + 3;
        }
        if (
          spot.talking &&
          one.doing !== null &&
          !one.doing.name.startsWith("wave")
        )
          one.doing = null;
        one.person.place(
          spot.x,
          spot.z,
          Math.atan2(hero.x - spot.x, hero.z - spot.z),
        );
        look.set(hero.x, hero.y + 1.45, hero.z);
        const expression: Expression = spot.talking
          ? "smile"
          : one.doing?.name === "laugh"
            ? "open"
            : "calm";
        one.person.update({
          dt,
          expression,
          ground: () => spot.y,
          lookAt: look,
          moving: one.doing === null ? null : { name: one.doing.name },
          pose: null,
          poseArms: false,
          speed: 0,
          time: seconds,
          turn: 0,
        });
        one.person.talk(spot.talking ? 0.65 : 0);
      }
      return claimed;
    },
  };
}
