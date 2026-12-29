import { Group } from "three";

import type { Actor } from "./actor.ts";
import type { Rigged } from "./heroes/hero.ts";
import { buildCharacter, type Character } from "./people/body/character.ts";
import { picturesRead } from "./people/body/people.ts";
import { clock } from "./people/matter.ts";
import type { PersonId } from "./people/town.ts";
import { personOfWho } from "./folk.ts";
import type { Look } from "./looks.ts";

// Everyone on the island who is a person (the beat cop, the man in the tux, the Vests, the purse snatcher, the band and its singer, the
// gang, the bazaar's sellers, the clerks in a story's scene) as a real person (`people/`) in their own colours: a top and trousers over
// one of the townspeople's builds (the cop is Kojo's, the tux and the thief Dayo's, the Vests Ama's, anyone else by their name).
// Each is made the first time it moves, one person every fifth of a second at most, so a crowd of them arriving never stalls the picture. They run as people run, by how fast they go, and stand breathing.
const builds: Readonly<Record<string, PersonId>> = {
  cop: "kojo",
  thief: "dayo",
  tux: "dayo",
  vest: "ama",
};
export const personFor = (name: string): PersonId =>
  builds[name] ??
  personOfWho(
    [...name].reduce((sum, letter) => sum + (letter.codePointAt(0) ?? 0), 0),
  );
// A pace is centimetres a tick, thirty ticks a second.
const metresPerSecond = 0.3;
let lastBuilt = Number.NEGATIVE_INFINITY;
const mayBuild = (seconds: number): boolean => {
  if (Math.abs(seconds - lastBuilt) < 0.2) return false;
  lastBuilt = seconds;
  return true;
};

// A person as a model an actor can wear (`actor.ts`): it moves by its pace, and cheers with a laugh.
function rigOf(person: Character): Rigged {
  let time = 0;
  const root = new Group();
  root.add(person.root);
  // Nobody is seen before the picture of their face is.
  person.root.visible = false;
  void picturesRead().then(() => {
    person.root.visible = true;
  });
  return {
    hip: person.legs,
    root,
    update(pace, dt, cheering) {
      time += dt;
      clock.value = time;
      person.update({
        dt,
        expression: cheering ? "open" : "calm",
        ground: () => 0,
        lookAt: null,
        moving: cheering ? { name: "cheer" } : null,
        pose: null,
        poseArms: false,
        speed: pace * metresPerSecond,
        time,
        turn: 0,
      });
    },
  };
}

export function asPerson(look: Look, name: string, simple: Actor): Actor {
  let worn = false;
  return {
    ...simple,
    move(pace, seconds, dt, ...rest) {
      if (!worn && mayBuild(seconds)) {
        worn = true;
        const tone = { value: 1 };
        simple.wear(
          rigOf(
            buildCharacter(personFor(name), {
              detail: 1,
              hairAmount: 0.35,
              tone,
              wear: { bottom: look.legs, top: look.body },
            }),
          ),
        );
      }
      simple.move(pace, seconds, dt, ...rest);
    },
  };
}
