import { Group } from "three";

import { single, type KitName } from "./kit/kit.ts";
import { kitMaterial } from "./kit/material.ts";

// The nine statues' masks, by statue (the rules' `statues.ts` order), modelled (`art/kit/masks.py`): each a plate cut to a face with two eye
// slits and a strap, and a mark of its own: a gold visor stripe, a fin, next to nothing (the Ice Runner's blank white), a mirror, a bull's
// horns, a grin, woven stripes, a miner's lamp, and a sunburst of rays.
export type MaskKind =
  | "fin"
  | "grin"
  | "horns"
  | "lamp"
  | "mirror"
  | "plain"
  | "rays"
  | "visor"
  | "weave";

export const masks: readonly {
  readonly detail: string;
  readonly kind: MaskKind;
}[] = [
  { detail: "#ffd166", kind: "visor" },
  { detail: "#5beac6", kind: "fin" },
  { detail: "#9ad7ff", kind: "plain" },
  { detail: "#ff3df2", kind: "mirror" },
  { detail: "#fff1b8", kind: "horns" },
  { detail: "#ff8a5b", kind: "grin" },
  { detail: "#ffd166", kind: "weave" },
  { detail: "#fff6c8", kind: "lamp" },
  { detail: "#ff9a3c", kind: "rays" },
];
const models: Readonly<Record<MaskKind, KitName>> = {
  fin: "mask-fin",
  grin: "mask-grin",
  horns: "mask-horns",
  lamp: "mask-lamp",
  mirror: "mask-mirror",
  plain: "mask-plain",
  rays: "mask-rays",
  visor: "mask-visor",
  weave: "mask-weave",
};

// A mask for a head of radius `r` (metres) that faces along +z, about the head's middle.
export function maskFor(index: number, r: number): Group {
  const mask = single(models[masks[index]?.kind ?? "plain"], kitMaterial());
  mask.name = "mask";
  mask.scale.setScalar(r);
  return mask;
}
