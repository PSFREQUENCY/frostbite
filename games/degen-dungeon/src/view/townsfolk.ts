import {
  Mesh,
  MeshStandardMaterial,
  Vector3,
  type Object3D,
  type Scene,
} from "three";

import { buildCharacter, type Character } from "./people/body/character.ts";
import type { Expression } from "./people/body/face.ts";
import { personOfWho } from "./folk.ts";
import { waveOf, type MoveName } from "./people/body/moves.ts";
import { picturesRead } from "./people/body/people.ts";
import { clock } from "./people/matter.ts";
import type { PersonId } from "./people/town.ts";

// Nakasato's townspeople up close (`people/`): the clerks, hustlers and people at the island's talks nearest the hero are drawn as real
// people, modelled, dressed and moving from recordings of real movement, instead of the city's simple figures, which stand in for them
// further off (`npcs.ts`). Each place has a person of its own (Rosa is the Rosa of ADOR's door); at most one of each is drawn at a time.
// They turn to the hero and look them in the eye, wave as the hero comes up, talk with their lips while their talk is up, and, left
// alone, get up to something: a laugh, a shrug, a peek, a yawn. Nothing here feeds the rules.
interface Point {
  readonly x: number;
  readonly y?: number;
  readonly z: number;
}
export interface Candidate {
  // Which way they look, if not at the hero; what they feel and do; and who they are, if not whoever the place has.
  readonly face?: Point;
  readonly feels?: Expression;
  readonly first?: boolean;
  readonly id: string;
  readonly moving?: MoveName | null;
  readonly person?: PersonId;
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
const hashOf = (text: string): number =>
  [...text].reduce(
    (sum, letter) => (sum * 31 + (letter.codePointAt(0) ?? 0)) >>> 0,
    7,
  );
// Whose place it is: Rosa's own, Frost's (Kojo's build and his locs, in white under a long coat), and everybody else's by the place's
// name, in the city's own shares (`folk.ts`).
export const personAt = (id: string): PersonId =>
  id === "rosa" ? "rosa" : id === "frost" ? "kojo" : personOfWho(hashOf(id));
const frostWear = { bottom: "#26364d", top: "#eef5fb" } as const;

const kept = 6;
// Frees what somebody was drawn with.
function letGo(root: Object3D): void {
  root.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const { geometry, material } = part as Mesh;
    geometry.dispose();
    for (const one of [material].flat()) {
      if (one instanceof MeshStandardMaterial)
        for (const map of [
          one.map,
          one.normalMap,
          one.bumpMap,
          one.roughnessMap,
        ])
          map?.dispose();
      one.dispose();
    }
  });
}

interface Placed {
  readonly person: Character;
  at: string | null;
  // When they came, when they were last spoken to or moved, and what they are doing for it.
  seen: boolean;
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
  // By who they are; Frost is somebody of his own.
  const placed = new Map<string, Placed>();
  const tone = { value: 1 };
  const look = new Vector3();
  const made = (
    key: string,
    id: PersonId,
    wanted: ReadonlyMap<string, Candidate>,
  ): Placed => {
    const known = placed.get(key);
    if (known !== undefined) return known;
    // So many real people at once are as many as are kept: past that, whoever has been out of sight the longest goes, pictures and all, but
    // never anybody wanted now, whose picture may only be on its way.
    if (placed.size >= kept) {
      const [oldest] = [...placed]
        .filter(([who, one]) => one.at === null && !wanted.has(who))
        .sort(([, a], [, b]) => a.since - b.since);
      if (oldest !== undefined) {
        const [gone, { person }] = oldest;
        placed.delete(gone);
        scene.remove(person.root);
        letGo(person.root);
      }
    }
    const person = buildCharacter(id, {
      detail: quality.detail,
      hairAmount: quality.hair,
      tone,
      ...(key === "frost" ? { wear: frostWear } : {}),
    });
    if (key === "frost") person.dress(true);
    person.root.visible = false;
    scene.add(person.root);
    const one: Placed = {
      at: null,
      doing: null,
      person,
      seen: false,
      since: 0,
    };
    // Nobody is seen before their face is: till its picture is read they stay the coarse figure they were.
    void picturesRead().then(() => {
      one.seen = true;
    });
    placed.set(key, one);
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
      const chosen = new Map<string, Candidate>();
      for (const each of [...candidates]
        .map((candidate) => ({
          candidate,
          gap: Math.hypot(candidate.x - hero.x, candidate.z - hero.z),
        }))
        .filter(({ candidate, gap }) => candidate.first || gap < closeBy)
        .sort(
          (a, b) =>
            Number(b.candidate.first ?? false) -
              Number(a.candidate.first ?? false) || a.gap - b.gap,
        )) {
        const { candidate } = each;
        const id =
          candidate.id === "frost"
            ? "frost"
            : (candidate.person ?? personAt(candidate.id));
        // The nearest, as many as are kept (and everybody who comes first).
        if (chosen.has(id) || (!candidate.first && chosen.size >= kept))
          continue;
        // One new person is built a frame, so a street full of them never stalls the picture.
        if (!placed.has(id)) {
          if (builtThisFrame) continue;
          builtThisFrame = true;
        }
        chosen.set(id, each.candidate);
      }
      for (const key of new Set([...chosen.keys(), ...placed.keys()])) {
        const spot = chosen.get(key);
        const id =
          spot === undefined ? "ama" : (spot.person ?? personAt(spot.id));
        const one =
          spot === undefined ? placed.get(key) : made(key, id, chosen);
        if (one === undefined) continue;
        one.person.root.visible = spot !== undefined && one.seen;
        if (spot === undefined || !one.seen) {
          one.at = null;
          continue;
        }
        claimed.add(spot.id);
        if (one.at !== spot.id) {
          // Come up to: a wave hello.
          one.at = spot.id;
          one.since = seconds;
          one.doing = { name: waveOf[id], until: seconds + 2.6 };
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
        const { face: to = hero } = spot;
        one.person.place(
          spot.x,
          spot.z,
          Math.atan2(to.x - spot.x, to.z - spot.z),
        );
        look.set(to.x, (to.y ?? spot.y) + 1.45, to.z);
        const expression: Expression =
          spot.feels !== undefined
            ? spot.feels
            : spot.talking
              ? "smile"
              : one.doing?.name === "laugh"
                ? "open"
                : "calm";
        one.person.update({
          dt,
          expression,
          ground: () => spot.y,
          lookAt: look,
          moving:
            spot.moving !== undefined
              ? spot.moving && { name: spot.moving }
              : one.doing && { name: one.doing.name },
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
