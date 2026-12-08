import type { Bone, Object3D } from "three";

import type { Look } from "../../roster/looks.ts";
import { blingOf } from "./bling.ts";
import { logosOf } from "./emblem.ts";
import { girthOf, topOf, wornOf } from "./extras.ts";
import { gripSpace, heldOf } from "./held.ts";
import { gearOf } from "./gear.ts";
import { hairOf } from "./hair.ts";
import { dressUp, type Style } from "./styles.ts";
import type { HeadPlan } from "./heads.ts";
import type { Kit } from "./kit.ts";
import type { Build, Dress } from "./palette.ts";

// Everything a wrestler wears over the melted body, put on in order: the top's details, hair, headgear, what they wear and the
// emblem, then their bling for how far they have come; and, apart, what they carry to the ring.
export interface Wearer {
  readonly bones: readonly Bone[];
  readonly build: Build;
  readonly dress: Dress;
  readonly look: Look;
  readonly plan: HeadPlan;
  // How blinged out they are, 0 to 5.
  readonly bling: number;
  // How much hair to grow, 0.2 to 1.
  readonly amount: number;
  // The style their ring gear is made over in (`styles.ts`), or none for a costume of their own.
  readonly style: Style | null;
}

export interface Outfit {
  // Meshes that ride joints of their own (coils of hair, emblems).
  readonly attached: Object3D[];
  // Whether they carry something (put in `held`).
  readonly carries: boolean;
}

export function outfitOf(kit: Kit, held: Kit, wearer: Wearer): Outfit {
  const { bones, build, dress, look, plan } = wearer;
  const girth = girthOf(build);
  topOf(kit, look, dress, girth);
  const hair = hairOf(kit, plan, look, dress, bones, wearer.amount);
  gearOf(kit, plan, look, dress);
  wornOf(kit, look, dress, girth);
  if (wearer.style !== null) dressUp(kit, wearer.style, dress, girth);
  const chestCovered = dress.colour.chest !== dress.skin;
  const attached = [
    ...hair.attached,
    ...logosOf(look, kit.frame, girth, bones, chestCovered),
    ...blingOf(kit, plan, look, dress, girth, wearer.bling, bones),
  ];
  const carries = heldOf(
    held.on("wristR", gripSpace(kit.frame.proportions.hands)),
    look,
    dress,
  );
  return { attached, carries };
}
