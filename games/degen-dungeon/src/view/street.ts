import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";

import { hash } from "./hash.ts";
import type { Kerb } from "./kerbs.ts";
import { many, type KitName, type Placed } from "./kit/kit.ts";
import { buildNotices } from "./notices.ts";
import {
  benches,
  bins,
  bollards,
  hydrants,
  lamps,
  mailboxes,
  meters,
  newsboxes,
  planters,
  signals,
  streetTrees,
} from "./pavement.ts";
import { neonOf } from "./signs/inks.ts";

// The street furniture of every block, modelled (`kit/`) and set out along the kerbs (`pavement.ts` says where): lamps with a banner and a
// blade of light, benches, bins, hydrants, planters, news and letter boxes, parking meters, bollards at the corners, gratings round the
// trees, and traffic lights at the crossroads going from green to amber to red; and what is posted there (`notices.ts`).
export interface Street {
  // The clock (seconds) and how dark it is (0 day, 1 night).
  run(seconds: number, night: number): void;
  readonly root: Group;
}

const up = new Vector3(0, 1, 0);
const one = new Vector3(1, 1, 1);
const standing = ({ turn, x, z }: Kerb, turned = 0): Matrix4 =>
  new Matrix4().compose(
    new Vector3(x, 0, z),
    new Quaternion().setFromAxisAngle(up, turn + turned),
    one,
  );
const pick = (list: readonly string[], index: number, salt: number): string =>
  list[Math.floor(hash(index, salt, 11) * list.length)] ?? "#ffffff";
const furniture: readonly (readonly [
  KitName,
  readonly Kerb[],
  readonly string[],
  number,
])[] = [
  ["lamp", lamps, neonOf, 0],
  // A bench looks at the people going by, its back to the road.
  ["bench", benches, ["#ffffff"], Math.PI],
  ["bin", bins, ["#2f4a43", "#33404f"], 0],
  ["hydrant", hydrants, ["#c8231b", "#d8a21a"], 0],
  ["planter", planters, ["#ff6f91", "#ffd166", "#f4f1ea", "#b48cff"], 0],
  ["newsbox", newsboxes, ["#1f5fa8", "#b3282d", "#1c7a55"], Math.PI],
  ["mailbox", mailboxes, ["#1d4f91"], Math.PI],
  ["meter", meters, ["#3c4650"], Math.PI],
  ["bollard", bollards, ["#ffffff"], 0],
  ["grate", streetTrees, ["#ffffff"], 0],
  ["signal", signals, ["#ffffff"], 0],
];

export function buildStreet(): Street {
  const root = new Group();
  root.name = "street";
  for (const [name, list, paints, turned] of furniture)
    root.add(
      many(
        name,
        list.map((kerb, index): Placed => [
          standing(kerb, turned),
          pick(paints, index, name.length),
        ]),
        false,
        name === "lamp" || name === "signal" ? 130 : 75,
      ),
    );
  // At night each lamp's blade is lit and throws a pool of light under it, out toward the road.
  const heads = new InstancedMesh(
    new SphereGeometry(0.5, 12, 8).scale(0.16, 0.04, 0.84),
    new MeshBasicMaterial({ color: "#fff1b8", toneMapped: false }),
    Math.max(1, lamps.length),
  );
  heads.name = "lamp-heads";
  const pools = new InstancedMesh(
    new CircleGeometry(4.2, 28).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      blending: AdditiveBlending,
      color: "#ffcf8a",
      depthWrite: false,
      opacity: 0,
      transparent: true,
    }),
    Math.max(1, lamps.length),
  );
  pools.name = "lamp-light";
  lamps.forEach((lamp, index) => {
    const at = standing(lamp);
    heads.setMatrixAt(
      index,
      at.clone().multiply(new Matrix4().makeTranslation(0, 5.42, 1.36)),
    );
    pools.setMatrixAt(
      index,
      at.clone().multiply(new Matrix4().makeTranslation(0, 0.05, 1.2)),
    );
  });
  // The lit lens of each set of lights, one facing each way.
  const lenses = new InstancedMesh(
    new CircleGeometry(0.105, 20),
    new MeshBasicMaterial({ color: "#ffffff", toneMapped: false }),
    signals.length * 2,
  );
  lenses.name = "signals";
  root.add(heads, pools, lenses, buildNotices());
  const lights = [
    new Color("#ff3b3b"),
    new Color("#ffb000"),
    new Color("#22e06a"),
  ];
  const poolMaterial = pools.material;
  let shown = -1;
  return {
    root,
    run(seconds, night) {
      heads.visible = night > 0.05;
      if (!Array.isArray(poolMaterial)) poolMaterial.opacity = night * 0.32;
      pools.visible = night > 0.05;
      const phase = (seconds % 12) / 12;
      const now = Math.floor(phase * 60);
      if (now === shown) return;
      shown = now;
      signals.forEach((signal, index) => {
        const mine = (phase + signal.pair * 0.5) % 1;
        const lit = mine < 0.45 ? 2 : mine < 0.55 ? 1 : 0;
        for (const side of [0, 1]) {
          const slot = index * 2 + side;
          lenses.setMatrixAt(
            slot,
            standing(signal, side * Math.PI).multiply(
              new Matrix4().makeTranslation(0, 4.32 - lit * 0.32, 0.295),
            ),
          );
          lenses.setColorAt(slot, lights[lit] ?? new Color("#ffffff"));
        }
      });
      lenses.instanceMatrix.needsUpdate = true;
      if (lenses.instanceColor !== null)
        lenses.instanceColor.needsUpdate = true;
    },
  };
}
