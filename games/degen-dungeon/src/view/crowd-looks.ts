import { creatures, isPerson, type CreatureId, type FolkId } from "./folk.ts";
import { part, whole, type KitName } from "./kit/kit.ts";
import { personOf } from "./people/body/people.ts";
import type { Kind } from "./people/crowd/company.ts";
import {
  close,
  falling,
  figureOf,
  headOf,
  modelled,
  tufts,
} from "./people/crowd/figures.ts";
import { styles, type Falling } from "./people/hair/cuts.ts";
import { locksOf } from "./people/hair/flowing.ts";
import { scalpOf } from "./people/hair/roots.ts";
import type { PersonId } from "./people/town.ts";

// How each of the city's folk looks in a crowd (`crowd-people.ts`): a townsperson made coarse with hair of their own, or a creature, which
// goes about in a townsperson's build and clothes with its own head and hide, or, being a snowman, in nothing of the kind.
const looks: Readonly<
  Record<
    PersonId,
    { readonly skin: string; readonly bottom: string; readonly shoes: string }
  >
> = {
  ama: { bottom: "#3a2a44", shoes: "#2b211b", skin: "#7a4a30" },
  arjun: { bottom: "#3b3a36", shoes: "#2b2f45", skin: "#935f3e" },
  conor: { bottom: "#4a3d30", shoes: "#4a3424", skin: "#dfae97" },
  dayo: { bottom: "#2a2f45", shoes: "#e8e4dc", skin: "#5a3424" },
  freya: { bottom: "#2f3b52", shoes: "#f2efe8", skin: "#e8bfa9" },
  kenji: { bottom: "#3a3f4c", shoes: "#ff5d3a", skin: "#d6a986" },
  kojo: { bottom: "#2b3550", shoes: "#3a2418", skin: "#4a2c1e" },
  lucia: { bottom: "#1d1b22", shoes: "#1f1a1a", skin: "#cf9c7c" },
  mateo: { bottom: "#3a4a63", shoes: "#5a3b26", skin: "#c69170" },
  mei: { bottom: "#2f6f62", shoes: "#2f6f62", skin: "#dfb494" },
  priya: { bottom: "#7a1f4a", shoes: "#7a1f4a", skin: "#a56e4a" },
  rosa: { bottom: "#1f4f5a", shoes: "#5a4a40", skin: "#8a5636" },
};
const flows = (id: PersonId): id is Falling => Object.hasOwn(styles, id);

// Each with a silhouette of their own from the shoulders up: Ama's cloud, Dayo's crop with a loose top, Kojo's locs, Rosa's silver cloud,
// and the falling hair of the rest in its own lengths and colours.
function hairOf(id: PersonId) {
  const packed = personOf(id);
  if (flows(id)) {
    const how = styles[id];
    return [
      falling(
        packed,
        locksOf(scalpOf(packed), how, how.long > 4 ? 120 : 150),
        how.dye[1],
        how.long > 4 ? 0.017 : 0.015,
      ),
      ...close(packed, how.dye[0], 0.02),
    ];
  }
  switch (id) {
    case "ama":
      return [...close(packed), ...tufts(packed, { many: 70, size: 0.06 })];
    case "dayo":
      return [
        ...close(packed),
        ...tufts(packed, {
          many: 60,
          size: 0.035,
          spread: [0.14, 0.14, 0.14],
          up: 0.05,
        }),
      ];
    case "kojo":
      return [
        ...close(packed),
        ...tufts(packed, {
          long: 5,
          many: 70,
          size: 0.014,
          spread: [0.13, 0.16, 0.13],
          up: 0.02,
        }),
      ];
    default:
      return [
        ...close(packed, "#b9b4ae"),
        ...tufts(packed, {
          colour: "#c9c4be",
          many: 80,
          size: 0.042,
          spread: [0.15, 0.13, 0.14],
        }),
      ];
  }
}

const joints = ["pelvis", "chest", "head", "elbowL", "elbowR"] as const;
// Every part of a whole model on the joint it is named for.
const jointed = (model: KitName) =>
  joints.flatMap((joint) => {
    const shape = part(model, joint);
    return shape === null ? [] : [modelled(shape, joint, null)];
  });

function creatureOf(id: CreatureId, cell: number): Omit<Kind, "most"> {
  const { body, head, hide, like } = creatures[id];
  const packed = personOf(like);
  const figure =
    body === null
      ? figureOf(packed, { add: jointed(head), only: [] })
      : figureOf(packed, {
          add: [modelled(whole(head), "head", headOf(packed))],
          cell,
          colours: { ...looks[body], skin: hide, top: "#94958f" },
          headless: true,
        });
  return { figure, packed };
}

// One of the city's folk as a figure: `cell` is how coarse (metres), `face` how coarse a person's face.
export function figureFor(
  id: FolkId,
  cell: number,
  face: number,
): Omit<Kind, "most"> {
  if (!isPerson(id)) return creatureOf(id, cell);
  const packed = personOf(id);
  return {
    figure: figureOf(packed, {
      add: hairOf(id),
      cell,
      colours: { ...looks[id], top: "#94958f" },
      face,
    }),
    packed,
  };
}
