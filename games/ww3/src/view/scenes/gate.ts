import {
  AdditiveBlending,
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  TorusGeometry,
} from "three";

import { symbols } from "../../ui/feed-words.ts";
import { lettering, paintedTexture } from "../canvas.ts";
import { clay, glow, metal } from "../clay.ts";
import { createCave, gateScale } from "./gate-cave.ts";
import { holoAt } from "./gate-path.ts";
import { createSpark } from "./spark.ts";
import { createHologram } from "./hologram.ts";

// The Fate Gate: a huge arched gate of gold-banded stone in a cyber cave (`gate-cave.ts`), twenty-one glowing symbols set round its arch
// and down its pillars, so big a person walking up to it comes no higher than its lowest symbol. The symbol the player is on glows
// brightest; when fate is asked, the doors swing open on a flood of light and the wrestler fate has picked walks out of it.

export interface GateMoment {
  // The symbol picked out (-1 for none), and how far open the doors are (0 to 1).
  readonly hover: number;
  readonly open: number;
  // How far the hologram over the player is shown (0 to 1), and the spark along its way (below 0 when it is gone).
  readonly holo: number;
  readonly spark: number;
}

export interface Gate {
  readonly group: Group;
  update(time: number, now: GateMoment): void;
}

// Half the gate's width (pillar to pillar) and the height its arch springs from, before it is scaled up to stand in the cave.
const span = 4.6;
const top = 6.4;

// Where each of the twenty-one symbols sits: along the arch, then down both pillars.
export function symbolSpot(at: number): readonly [number, number] {
  if (at < 11) {
    const angle = Math.PI * (0.06 + (0.88 * at) / 10);
    return [Math.cos(angle) * span, top + Math.sin(angle) * span];
  }
  const row = (at - 11) % 5;
  const side = at < 16 ? -1 : 1;
  return [side * span, top - 0.9 - row * 1.1];
}

export function createGate(): Gate {
  const outer = new Group();
  const hologram = createHologram();
  const cave = createCave();
  const spark = createSpark();
  outer.add(cave.group, hologram.group, spark.group);
  const group = new Group();
  group.scale.setScalar(gateScale);
  outer.add(group);
  const stone = clay("#4a3a5a", { prints: 0.08 });
  const gold = metal("#f2c74a");
  for (const side of [-1, 1]) {
    const pillar = new Mesh(new BoxGeometry(1.7, top, 1.7), stone);
    pillar.position.set(side * span, top / 2, -4);
    pillar.castShadow = true;
    group.add(pillar);
  }
  const arch = new Mesh(new TorusGeometry(span, 0.85, 10, 32, Math.PI), stone);
  arch.position.set(0, top, -4);
  group.add(arch);
  const band = new Mesh(new TorusGeometry(span, 0.16, 8, 32, Math.PI), gold);
  band.position.set(0, top, -3.15);
  group.add(band);
  // The light behind the doors.
  const light = new Mesh(
    new PlaneGeometry(span * 1.7, top + span),
    new MeshBasicMaterial({
      blending: AdditiveBlending,
      color: "#ffe9b0",
      depthWrite: false,
      fog: false,
      transparent: true,
    }),
  );
  light.position.set(0, (top + span) / 2, -4.6);
  group.add(light);
  const leaf = span - 0.85;
  const doors = [-1, 1].map((side) => {
    const hinge = new Group();
    hinge.position.set(side * leaf, 0, -4);
    const door = new Mesh(
      new BoxGeometry(leaf, top + span * 0.8, 0.35),
      metal("#5a4a2a"),
    );
    door.position.set((-side * leaf) / 2, (top + span * 0.8) / 2, 0);
    door.castShadow = true;
    hinge.add(door);
    for (let stud = 0; stud < 4; stud += 1) {
      const bar = new Mesh(new BoxGeometry(leaf * 0.9, 0.18, 0.1), gold);
      bar.position.set((-side * leaf) / 2, 1.6 + stud * 2.4, 0.22);
      hinge.add(bar);
    }
    group.add(hinge);
    return { hinge, side };
  });
  const medallions = symbols.map(([glyph], at) => {
    const face = paintedTexture(128, 128, (ink, width, height) => {
      ink.fillStyle = "#1a0a2a";
      ink.beginPath();
      ink.arc(width / 2, height / 2, 60, 0, Math.PI * 2);
      ink.fill();
      lettering(
        ink,
        glyph,
        width / 2,
        height / 2 + 4,
        64,
        "#fff3c0",
        "sans-serif",
      );
    });
    const [x, y] = symbolSpot(at);
    const disc = new Mesh(
      new CircleGeometry(0.42, 32),
      new MeshBasicMaterial({
        color: "#ffffff",
        fog: false,
        map: face,
        side: DoubleSide,
      }),
    );
    disc.position.set(x, y, -3.05);
    const rim = new Mesh(
      new CylinderGeometry(0.5, 0.5, 0.1, 32),
      glow("#f2c74a", 1.4),
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, y, -3.12);
    group.add(disc, rim);
    return { disc, rim };
  });
  return {
    group: outer,
    update(time, { holo, hover, open, spark: along }) {
      cave.update(time);
      spark.update(along, time);
      hologram.update(time, Math.max(0, hover), holo, holoAt, open);
      for (const { hinge, side } of doors)
        hinge.rotation.y = side * open * 1.35;
      light.material.opacity = 0.15 + open * 0.85;
      medallions.forEach(({ disc, rim }, at) => {
        const lit = at === hover;
        const pulse = 1 + Math.sin(time * 3 + at * 0.7) * 0.06;
        disc.scale.setScalar(lit ? 1.35 + Math.sin(time * 8) * 0.08 : pulse);
        rim.scale.setScalar(lit ? 1.4 : pulse);
      });
    },
  };
}

export { gateScale } from "./gate-cave.ts";
