import {
  AdditiveBlending,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
} from "three";

import { deckRadius } from "../rules/constants.ts";
import { envoyAt, padAt, stallAt } from "../rules/saucer-deck.ts";
import { one } from "./kit/kit.ts";

// A saucer big enough to walk in (`rules/saucer-deck.ts`), modelled whole (`art/kit/aliens.py`): a brushed hull 26 metres across with its
// lights, a round deck of plates and lines of light over the beam's iris, a ribbed glass dome over it, consoles all round the rim, the
// envoy's podium ahead of the beam, the star stall's floating crescent to one side and the beam-down pad to the other. The visitors are
// small, big-headed and dark-eyed: the envoy and the stall's keeper stand at their places, and three more wander the rim; each breathes,
// bobs and turns to look at the hero. Everything here is for the eye; nothing feeds the rules. The deck's floor is `deckHeight` metres
// over the street.
export const deckHeight = 25;
const reach = deckRadius / 100;
const glow = (colour: string, opacity: number): MeshBasicMaterial =>
  new MeshBasicMaterial({
    blending: AdditiveBlending,
    color: colour,
    depthWrite: false,
    opacity,
    side: DoubleSide,
    transparent: true,
  });

export interface Visitor {
  readonly root: Group;
  readonly head: Group;
  readonly arm: Group;
}
// One visitor in its own colour: its body, and on it a head and two arms that move.
export function buildVisitor(skin = "#a9e8c8"): Visitor {
  const root = new Group();
  root.name = "visitor";
  const head = one("visitorhead", skin);
  head.position.y = 1.2;
  const arm = one("visitorarm", skin);
  arm.position.set(0.17, 0.98, 0);
  const other = one("visitorarm", skin);
  other.position.set(-0.17, 0.98, 0);
  other.rotation.y = Math.PI * 0.94;
  root.add(one("visitor", skin), head, arm, other);
  return { arm, head, root };
}

export interface Mothership {
  readonly root: Group;
  // Each frame: the clock, and where the hero stands on the deck (metres from its middle), or null when nobody is aboard.
  animate(
    seconds: number,
    hero: { readonly x: number; readonly z: number } | null,
  ): void;
}

const at = ({
  x,
  z,
}: {
  readonly x: number;
  readonly z: number;
}): readonly [number, number] => [x / 100, z / 100];

export function buildMothership(): Mothership {
  const root = new Group();
  root.name = "mothership";
  const [ex, ez] = at(envoyAt);
  const podium = one("podium");
  podium.position.set(ex, 0, ez);
  const [sx, sz] = at(stallAt);
  const counter = one("starstall");
  counter.position.set(sx, 0, sz);
  root.add(one("mothership", "#ffffff", true), podium, counter);
  // What the stall sells, turning over its bowls: a map of stars in a globe, a stone off the moon, and gum from very far away.
  const shown = (["knot", "rock-a", "lantern"] as const).map((name, k) => {
    const wonder = one(name, ["#ffd166", "#b4b7c0", "#ff5d9e"][k]);
    wonder.scale.setScalar([0.24, 0.17, 0.3][k] ?? 0.2);
    const angle = Math.PI + (k - 1) * 0.75;
    wonder.position.set(
      sx + Math.cos(angle) * 0.92,
      1.4,
      sz + Math.sin(angle) * 0.92,
    );
    root.add(wonder);
    return wonder;
  });
  const [px, pz] = at(padAt);
  const pad = new Mesh(new RingGeometry(0.7, 1.1, 40), glow("#5beac6", 0.85));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(px, 0.05, pz);
  root.add(pad);
  // The envoy, the stall's keeper, and three who wander the rim.
  const envoy = buildVisitor("#c7d6ff");
  envoy.root.scale.setScalar(1.25);
  envoy.root.position.set(ex, 0.35, ez);
  const keeper = buildVisitor("#b7f0a8");
  keeper.root.position.set(sx + 1.4, 0, sz);
  const wanderers = ["#a9e8c8", "#d9b8ff", "#ffd8a8"].map((skin) =>
    buildVisitor(skin),
  );
  const visitors = [envoy, keeper, ...wanderers];
  root.add(...visitors.map((each) => each.root));
  return {
    animate(seconds, hero) {
      shown.forEach((wonder, k) => {
        wonder.position.y = 1.4 + Math.sin(seconds * 1.8 + k) * 0.08;
        wonder.rotation.y = seconds * (0.8 + k * 0.3);
      });
      pad.scale.setScalar(1 + Math.sin(seconds * 4) * 0.06);
      wanderers.forEach((each, k) => {
        const angle =
          seconds * 0.12 * (k % 2 === 0 ? 1 : -1) + (k * Math.PI * 2) / 3;
        const path = reach - 3 - k * 0.6;
        // Politely round the hero, never through them.
        const gap =
          hero === null
            ? 9
            : Math.hypot(
                hero.x - Math.cos(angle) * path,
                hero.z - Math.sin(angle) * path,
              );
        const radius = path - Math.max(0, 1.6 - gap) * 0.9;
        each.root.position.set(
          Math.cos(angle) * radius,
          0,
          Math.sin(angle) * radius,
        );
        each.root.rotation.y = -angle + (k % 2 === 0 ? 0 : Math.PI);
      });
      visitors.forEach((each, k) => {
        // Breathing and a bob, an arm that waves, and the head turned to the hero when they are aboard.
        each.root.position.y =
          (k === 0 ? 0.35 : 0) + Math.abs(Math.sin(seconds * 2.2 + k)) * 0.04;
        each.arm.rotation.z =
          k < 2 ? 0.3 + Math.max(0, Math.sin(seconds * 5 + k)) * 1.6 : 0.2;
        const here = each.root.position;
        const facing =
          hero === null
            ? Math.sin(seconds * 0.6 + k) * 0.6
            : Math.atan2(hero.x - here.x, hero.z - here.z) -
              each.root.rotation.y;
        each.head.rotation.y = Math.max(
          -1.1,
          Math.min(1.1, Math.atan2(Math.sin(facing), Math.cos(facing))),
        );
        if (k < 2 && hero !== null)
          each.root.rotation.y =
            Math.atan2(hero.x - here.x, hero.z - here.z) * 0.6;
      });
    },
    root,
  };
}
