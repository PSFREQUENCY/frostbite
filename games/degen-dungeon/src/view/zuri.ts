import { Group, Matrix4, Quaternion, Vector3 } from "three";

import { fanOfTickets } from "./dash-ticket.ts";
import { buildCharacter } from "./people/body/character.ts";
import type { MoveName } from "./people/body/moves.ts";
import { personOf, picturesRead, placeOf } from "./people/body/people.ts";
import { scalpOf } from "./people/hair/roots.ts";
import { clock } from "./people/matter.ts";
import { wearPlumes } from "./plumes.ts";

// Miss Mirinda, the Degen Dash's host, about thirty, with a queen of long ago in her: tall and poised, deep brown skin, an Afro-hawk (a tall
// ridge of tight coils from brow to nape over close-cropped sides) rising behind a gold diadem with a plume in it (`plumes.ts`), feathers at
// her ears, a broad collar of turquoise and carnelian, gold on her arms, and a turquoise two-piece: a deep crop top, and a long skirt low on
// her hips, open high up one side. In her hand is a fan of gold tickets. She is modelled and dressed as the townspeople are
// (`art/people/cast.py`), and is nobody but herself. An original design, and a draft for the owner.
export interface Moment {
  // Whoever she is with (metres): she looks at them, and holds her tickets out to them.
  readonly guest?: Vector3 | null;
  readonly moving?: MoveName | null;
  readonly talking: boolean;
}
export interface Host {
  // Moves her for a pace (centimetres a tick), the clock, and what is going on. She is made the first time this is asked.
  pose(pace: number, seconds: number, moment: Moment): void;
  readonly root: Group;
}
// Her right hand closed on the tickets.
const grip = {
  indexR: 0.95,
  middleR: 1.15,
  pinkyR: 1.35,
  ringR: 1.25,
  spreadR: 0,
  "thumb.inR": 0.7,
  thumbR: 0.35,
};
// How near somebody is before she lifts the tickets to them (metres), and where in front of her she holds them (her own right is -x).
const near = 5.5;
const shown = new Vector3(-0.21, 1.2, 0.3);

// Herself, once she is wanted: a body, the tickets in her hand, and that hand.
function made(root: Group, withTickets: boolean) {
  const person = buildCharacter("mirinda", {
    detail: 1,
    hairAmount: 0.8,
    tone: { value: 1 },
  });
  // Between her thumb and fingers, the cards standing up past the thumb (her right hand's is at its -x), their print away from her palm.
  const held = new Vector3(-0.03, -person.palm * 0.62, person.palm * 0.2);
  const tickets = fanOfTickets();
  tickets.applyMatrix4(
    new Matrix4().makeBasis(
      new Vector3(0, -1, 0),
      new Vector3(-1, 0, 0),
      new Vector3(0, 0, -1),
    ),
  );
  tickets.position.copy(held);
  const wrist = person.root.getObjectByName("wristR") ?? person.root;
  if (withTickets) wrist.add(tickets);
  // Nobody is seen before their face is.
  person.root.visible = false;
  void picturesRead().then(() => {
    person.root.visible = true;
  });
  root.add(person.root);
  const modelled = personOf("mirinda");
  const plumes = wearPlumes(
    person.root.getObjectByName("head") ?? person.root,
    scalpOf(modelled),
    modelled.ears.map(placeOf),
  );
  return { held, person, plumes, wrist };
}

export function buildZuri({ tickets = true } = {}): Host {
  const root = new Group();
  root.name = "zuri";
  let her: ReturnType<typeof made> | null = null;
  let last = 0;
  let lifted = 0;
  const [at, thumb, rest, pole] = [
    new Vector3(),
    new Vector3(),
    new Vector3(),
    new Vector3(),
  ];
  const way = new Quaternion();
  return {
    pose(pace, seconds, { guest = null, moving = null, talking }) {
      her ??= made(root, tickets);
      const { held, person, plumes, wrist } = her;
      const dt = Math.min(0.1, Math.max(0, seconds - last));
      last = seconds;
      clock.value = seconds;
      const close =
        guest !== null && guest.distanceTo(root.position) < near && pace === 0;
      person.talk(talking ? 0.8 : 0);
      person.update({
        dt,
        expression: talking || close || moving !== null ? "smile" : "calm",
        ground: () => root.position.y,
        lookAt: guest,
        moving: moving === null ? null : { name: moving },
        pose: tickets ? grip : null,
        poseArms: false,
        speed: pace * 0.3,
        time: seconds,
        turn: 0,
      });
      plumes.sway(dt);
      const want = tickets && close && moving === null ? 1 : 0;
      lifted += (want - lifted) * (1 - Math.exp(-5 * dt));
      if (lifted < 0.01) return;
      // Up from wherever the walk left her hand to before her, the cards upright.
      root.updateWorldMatrix(true, true);
      root.getWorldQuaternion(way);
      wrist.localToWorld(rest.copy(held));
      at.copy(shown)
        .setY(shown.y + Math.sin(seconds * 1.3) * 0.006)
        .applyQuaternion(way)
        .add(root.position)
        .lerp(rest, 1 - lifted);
      thumb.set(0.12, 1, 0.05).applyQuaternion(way);
      pole.set(-0.75, -1, -0.35).applyQuaternion(way);
      person.grasp("R", { at, held, pole, thumb });
    },
    root,
  };
}
