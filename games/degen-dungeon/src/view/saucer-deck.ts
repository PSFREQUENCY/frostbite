import {
  AdditiveBlending,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  SphereGeometry,
  TorusGeometry,
  type Material,
} from "three";

import { deckRadius } from "../rules/constants.ts";
import { envoyAt, padAt, stallAt } from "../rules/saucer-deck.ts";

// A saucer big enough to walk in (`rules/saucer-deck.ts`): a silver lens of a hull, 26 metres across, under a round deck lit from below,
// a glass dome over it, consoles round the rim with screens that ripple, the envoy's podium ahead of the beam, the star stall's floating
// counter to one side and the beam-down pad's ring to the other. The visitors are small, silver-green and big-eyed: the envoy and the
// stall's keeper stand at their places, and three more wander the rim; each breathes, bobs, blinks and turns to look at the hero.
// Everything here is for the eye; nothing feeds the rules. The deck's floor is `deckHeight` metres over the street.
export const deckHeight = 25;
const reach = deckRadius / 100;

const cache = new Map<string, Material>();
const lit = (colour: string, metal = 0.2, rough = 0.5): Material => {
  const key = `${colour}|${String(metal)}|${String(rough)}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const made = new MeshStandardMaterial({
    color: colour,
    metalness: metal,
    roughness: rough,
  });
  cache.set(key, made);
  return made;
};
const glow = (colour: string, opacity = 1): Material => {
  const key = `glow|${colour}|${String(opacity)}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const made = new MeshBasicMaterial({
    blending: AdditiveBlending,
    color: colour,
    depthWrite: false,
    opacity,
    side: DoubleSide,
    transparent: opacity < 1,
  });
  cache.set(key, made);
  return made;
};

export interface Visitor {
  readonly root: Group;
  readonly head: Group;
  readonly lids: readonly Mesh[];
  readonly arm: Group;
}
// One visitor: a pear of a body, a big round head with two large dark eyes and lids that blink, two antennae with glowing tips, thin arms.
export function buildVisitor(skin = "#a9e8c8"): Visitor {
  const root = new Group();
  root.name = "visitor";
  const body = new Mesh(
    new SphereGeometry(0.34, 16, 12),
    lit(skin, 0.35, 0.35),
  );
  body.scale.set(1, 1.5, 0.85);
  body.position.y = 0.62;
  const head = new Group();
  head.position.y = 1.35;
  const skull = new Mesh(
    new SphereGeometry(0.36, 18, 14),
    lit(skin, 0.35, 0.35),
  );
  skull.scale.set(1.1, 1, 1);
  const lids: Mesh[] = [];
  for (const side of [-1, 1]) {
    const eye = new Mesh(
      new SphereGeometry(0.11, 12, 10),
      lit("#0b0b1e", 0.6, 0.08),
    );
    eye.scale.set(1.4, 0.8, 0.5);
    eye.position.set(side * 0.15, 0.02, 0.3);
    eye.rotation.z = side * -0.35;
    const lid = new Mesh(
      new SphereGeometry(0.118, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      lit(skin, 0.35, 0.35),
    );
    lid.position.copy(eye.position);
    lid.rotation.set(-1.4, 0, side * -0.35);
    lid.scale.set(1.45, 0.85, 0.55);
    lids.push(lid);
    const stalk = new Mesh(
      new CylinderGeometry(0.012, 0.016, 0.34, 6),
      lit(skin),
    );
    stalk.position.set(side * 0.14, 0.42, -0.02);
    stalk.rotation.z = side * -0.3;
    const tip = new Mesh(
      new SphereGeometry(0.045, 8, 6),
      glow(side < 0 ? "#ff5dd8" : "#38e8ff"),
    );
    tip.position.set(side * 0.19, 0.58, -0.02);
    head.add(eye, lid, stalk, tip);
  }
  head.add(skull);
  const arm = new Group();
  arm.position.set(0.3, 0.92, 0);
  const limb = new Mesh(new CylinderGeometry(0.035, 0.03, 0.55, 6), lit(skin));
  limb.position.y = -0.27;
  arm.add(limb);
  const other = arm.clone();
  other.position.x = -0.3;
  root.add(body, head, arm, other);
  return { arm, head, lids, root };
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
  const hull = new Mesh(
    new SphereGeometry(1, 40, 14),
    lit("#c9d2e6", 0.75, 0.28),
  );
  hull.scale.set(reach + 1.8, 2.6, reach + 1.8);
  hull.position.y = -0.9;
  const deck = new Mesh(
    new CylinderGeometry(reach, reach, 0.2, 48),
    lit("#2a2f4a", 0.4, 0.6),
  );
  deck.position.y = -0.1;
  const tiles = new Mesh(
    new RingGeometry(2, reach - 0.6, 48, 3),
    glow("#38e8ff", 0.16),
  );
  tiles.rotation.x = -Math.PI / 2;
  tiles.position.y = 0.02;
  const rim = new Mesh(
    new TorusGeometry(reach + 1.2, 0.3, 10, 64),
    glow("#ff4fd8"),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = -0.4;
  const dome = new Mesh(
    new SphereGeometry(reach, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new MeshStandardMaterial({
      color: "#9ff3ff",
      depthWrite: false,
      opacity: 0.14,
      roughness: 0.05,
      side: DoubleSide,
      transparent: true,
    }),
  );
  dome.scale.y = 0.5;
  const belly = new Mesh(
    new CylinderGeometry(2.6, 3.4, 0.6, 24),
    glow("#5beac6", 0.85),
  );
  belly.position.y = -3.2;
  root.add(hull, deck, tiles, rim, dome, belly);
  // Consoles round the rim, each with a screen that ripples.
  const screens: Mesh[] = [];
  for (let k = 0; k < 10; k += 1) {
    const angle = (k / 10) * Math.PI * 2 + 0.3;
    const console = new Mesh(
      new CylinderGeometry(0.5, 0.7, 1, 6),
      lit("#3a4166", 0.6, 0.4),
    );
    const [cx, cz] = [
      Math.cos(angle) * (reach - 1.1),
      Math.sin(angle) * (reach - 1.1),
    ];
    console.position.set(cx, 0.5, cz);
    const screen = new Mesh(
      new SphereGeometry(0.42, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      glow(k % 2 === 0 ? "#38e8ff" : "#b8ff6b", 0.7),
    );
    screen.position.set(cx, 1.05, cz);
    screens.push(screen);
    root.add(console, screen);
  }
  // The envoy's podium, the star stall's floating counter with three wonders on it, and the pad's ring of light.
  const [ex, ez] = at(envoyAt);
  const podium = new Mesh(
    new CylinderGeometry(0.8, 1, 0.35, 24),
    lit("#e6ecff", 0.7, 0.3),
  );
  podium.position.set(ex, 0.17, ez);
  const [sx, sz] = at(stallAt);
  const counter = new Mesh(
    new CylinderGeometry(1.1, 0.9, 0.9, 20),
    lit("#4b2a80", 0.5, 0.4),
  );
  counter.position.set(sx, 0.75, sz);
  const wonders = [
    ["#ffd166", new SphereGeometry(0.16, 12, 8)],
    ["#9aa4b8", new SphereGeometry(0.2, 7, 5)],
    ["#ff5d9e", new CylinderGeometry(0.06, 0.06, 0.3, 8)],
  ] as const;
  const shown = wonders.map(([colour, shape], k) => {
    const wonder = new Mesh(
      shape,
      k === 0 ? glow(colour) : lit(colour, 0.3, 0.6),
    );
    wonder.position.set(sx - 0.5 + k * 0.5, 1.4, sz);
    root.add(wonder);
    return wonder;
  });
  const [px, pz] = at(padAt);
  const pad = new Mesh(new RingGeometry(0.7, 1.1, 40), glow("#5beac6", 0.85));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(px, 0.05, pz);
  root.add(podium, counter, pad);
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
      for (const screen of screens)
        screen.scale.y = 1 + Math.sin(seconds * 3 + screen.position.x) * 0.15;
      shown.forEach((wonder, k) => {
        wonder.position.y = 1.4 + Math.sin(seconds * 1.8 + k) * 0.08;
        wonder.rotation.y = seconds * (0.8 + k * 0.3);
      });
      pad.scale.setScalar(1 + Math.sin(seconds * 4) * 0.06);
      wanderers.forEach((each, k) => {
        const angle =
          seconds * 0.12 * (k % 2 === 0 ? 1 : -1) + (k * Math.PI * 2) / 3;
        const radius = reach - 3 - k * 0.6;
        each.root.position.set(
          Math.cos(angle) * radius,
          0,
          Math.sin(angle) * radius,
        );
        each.root.rotation.y = -angle + (k % 2 === 0 ? 0 : Math.PI);
      });
      visitors.forEach((each, k) => {
        // Breathing and a bob, a blink every few seconds, an arm that waves, and the head turned to the hero when they are aboard.
        each.root.position.y =
          (k === 0 ? 0.35 : 0) + Math.abs(Math.sin(seconds * 2.2 + k)) * 0.04;
        const blink = (seconds + k * 0.77) % 3.6 < 0.12;
        for (const lid of each.lids) lid.visible = blink;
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
