import { type InstancedMesh, Object3D, Vector3 } from "three";

import type { Somebody } from "../town.ts";
import type { PackedPerson } from "../body/people.ts";
import type { Tone } from "../palette.ts";
import { cloudOfCoils, frame, type Plenty, type Spring } from "./clouds.ts";
import { styles } from "./cuts.ts";
import { flowing } from "./flowing.ts";
import { freeAfro } from "./free.ts";
import { hawk, undercrown } from "./hawk.ts";
import { locs } from "./locs.ts";
import { type Scalp, scalpOf } from "./roots.ts";
import { closeHair } from "./styles.ts";

// Each one's hair (the kit's coily styles): Kojo's locs, Ama's big cloud of coils, Dayo's afro, free and full, and Rosa's smaller cloud, gone
// silver; Miss Mirinda's Afro-hawk (`hawk.ts`); and the falling hair of the rest (`flowing.ts`). Hair grows from the scalp it was measured on, and keeps off the face.
export interface Hair {
  // The joints a bounce moves, each with where it rests.
  readonly springs: readonly Spring[];
  // Where Zora's puffs are tied, for their gold beads.
  readonly ties: readonly Object3D[];
  // How much of the hair is drawn (0 to 1), for someone far off.
  thin(share: number): void;
}

const afro = (
  head: Object3D,
  scalp: Scalp,
  tone: Tone,
  galaxy: { value: number },
  plenty: Plenty,
  { grey, size }: { readonly grey: number; readonly size: number } = {
    grey: 0,
    size: 1,
  },
): { drawn: readonly InstancedMesh[]; springs: readonly Spring[] } => {
  const e = scalp.unit;
  const joint = new Object3D();
  const rest = scalp.centre.clone().add(new Vector3(0, e * 2.3, -e * 1.25));
  joint.position.copy(rest);
  head.add(joint);
  const radii = new Vector3(e * 7.1, e * 6.2, e * 6.1).multiplyScalar(size);
  // Off the face: above the brow in front, and behind the line of the ears below it.
  const keep = (at: Vector3): boolean => {
    const y = at.y + rest.y - scalp.centre.y;
    const z = at.z + rest.z - scalp.centre.z;
    const x = Math.abs(at.x);
    const brow = e * (2.75 - 0.05 * (x / e) ** 2);
    if (z > e * 0.2 && y < brow) return x > e * 3.5 && z < e * 0.45;
    if (z > -e * 0.9 && y < e * 1.4) return x > e * 3.2;
    return y > -e * 3.4;
  };
  const drawn = cloudOfCoils(
    joint,
    radii,
    3100,
    1.28,
    tone,
    galaxy,
    plenty,
    3,
    keep,
    grey,
  );
  // Curls from the hairline itself, framing the face.
  frame(head, scalp, tone, galaxy, radii, plenty, grey);
  return { drawn, springs: [{ joint, rest }] };
};

export function hairOf(
  hero: Somebody,
  head: Object3D,
  person: PackedPerson,
  tone: Tone,
  galaxy: { value: number },
  plenty: Plenty,
): Hair {
  const scalp = scalpOf(person);
  const thin =
    (drawn: readonly InstancedMesh[]) =>
    (share: number): void => {
      for (const mesh of drawn) {
        const whole = mesh.instanceMatrix.count;
        mesh.count = Math.max(1, Math.round(whole * share));
      }
    };
  switch (hero) {
    case "arjun":
    case "conor":
    case "freya":
    case "kenji":
    case "lucia":
    case "mateo":
    case "mei":
    case "priya": {
      const { drawn, thin: thinned } = flowing(
        scalp,
        styles[hero],
        tone,
        plenty,
      );
      head.add(drawn);
      return { springs: [], thin: thinned, ties: [] };
    }
    case "kojo":
      closeHair(head, scalp, tone, plenty, null);
      return {
        springs: locs(head, scalp, tone, plenty),
        thin: thin([]),
        ties: [],
      };
    case "ama": {
      const { drawn, springs } = afro(head, scalp, tone, galaxy, plenty);
      return { springs, thin: thin(drawn), ties: [] };
    }
    case "dayo": {
      closeHair(head, scalp, tone, plenty, null);
      const { drawn, springs } = freeAfro(head, scalp, tone, plenty);
      return { springs, thin: thin(drawn), ties: [] };
    }
    case "mirinda": {
      const clear = undercrown(scalp);
      closeHair(head, clear, tone, plenty, null);
      const { drawn, springs } = hawk(head, clear, tone, plenty);
      return { springs, thin: thin(drawn), ties: [] };
    }
    case "rosa": {
      // A smaller cloud, gone silver.
      const { drawn, springs } = afro(head, scalp, tone, galaxy, plenty, {
        grey: 0.85,
        size: 0.72,
      });
      return { springs, thin: thin(drawn), ties: [] };
    }
  }
}
