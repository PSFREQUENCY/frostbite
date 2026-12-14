import {
  CapsuleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
  type Material,
} from "three";

import { lettering, paintedTexture } from "../canvas.ts";
import { clay, glow, ownClay } from "../clay.ts";
import { createPenthouse } from "./penthouse.ts";

// The hometown's architecture: futuristic and soft, with no hard corner anywhere. Each front is a sweep of curved wall following the
// ring, with arched doors and round windows, and behind it towers like river stones stood on end, banded by glowing rings and capped
// with domes; at the centre of the plaza rises the spire, a stack of swelling forms wound round with light. Everything faces the
// centre: a part placed at an angle round the ring turns to look in.

// Turns an object placed at (cos a, sin a) on the ring to face the centre.
export function faceIn(part: { rotation: { y: number } }, angle: number): void {
  part.rotation.y = Math.atan2(-Math.cos(angle), -Math.sin(angle));
}

// An arched opening: a rectangle with a half-circle on top, `width` wide and `height` tall to the top of the arch.
export function archShape(width: number, height: number): ShapeGeometry {
  const half = width / 2;
  const shape = new Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(-half, height - half);
  shape.absarc(0, height - half, half, Math.PI, 0, true);
  shape.lineTo(half, 0);
  shape.lineTo(-half, 0);
  return new ShapeGeometry(shape, 16);
}

// A neon sign facing in, with its lettering painted once.
export function neonSign(text: string, colour: string, width: number): Mesh {
  const texture = paintedTexture(320, 64, (ink, w, h) => {
    ink.fillStyle = "#0b0716";
    ink.fillRect(0, 0, w, h);
    lettering(
      ink,
      text,
      w / 2,
      h / 2,
      text.length > 12 ? 24 : 30,
      colour,
      "Impact, sans-serif",
    );
  });
  return new Mesh(
    new PlaneGeometry(width, 0.65),
    new MeshBasicMaterial({ color: "#ffffff", fog: false, map: texture }),
  );
}

// A front's curved wall round the ring from `angle - span / 2` to `angle + span / 2`, at `radius`, `height` tall, with a rounded lip
// along its top.
export function curvedWall(
  angle: number,
  span: number,
  radius: number,
  height: number,
  paint: Material,
): Group {
  const made = new Group();
  // Three's cylinders go round from +z; the ring's angles from +x.
  const start = Math.PI / 2 - (angle + span / 2);
  const wall = new Mesh(
    new CylinderGeometry(radius, radius, height, 20, 1, true, start, span),
    paint,
  );
  wall.position.y = height / 2;
  wall.material.side = DoubleSide;
  wall.castShadow = true;
  wall.receiveShadow = true;
  const lip = new Mesh(
    new TorusGeometry(radius - 0.1, 0.32, 8, 28, span),
    paint,
  );
  lip.rotation.x = -Math.PI / 2;
  lip.rotation.z = -(angle + span / 2);
  lip.position.y = height;
  made.add(wall, lip);
  return made;
}

// A tower behind a front: a tall rounded stone with glowing rings round it and a dome on top, `tall` metres high.
export function tower(
  x: number,
  z: number,
  tall: number,
  paint: Material,
  ring: string,
): Group {
  const made = new Group();
  const radius = 1.4 + (tall % 3) * 0.4;
  const body = new Mesh(
    new CapsuleGeometry(radius, Math.max(0.1, tall - radius * 2), 6, 20),
    paint,
  );
  body.position.y = tall / 2;
  body.castShadow = true;
  made.add(body);
  for (let band = 0; band < 3; band += 1) {
    const glowRing = new Mesh(
      new TorusGeometry(radius + 0.15, 0.08, 6, 32),
      glow(ring, 1.6),
    );
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.y = tall * (0.35 + band * 0.2);
    made.add(glowRing);
  }
  const dome = new Mesh(
    new SphereGeometry(radius * 0.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    glow(ring, 0.6),
  );
  dome.position.y = tall - 0.1;
  made.add(dome);
  made.position.set(x, 0, z);
  return made;
}

// The plaza's spire: swelling forms stacked high, wound with rings of light, a crown that turns, and the town's name lit round it.
export function createSpire(): {
  readonly group: Group;
  lift(rise: number): void;
  update(time: number): void;
} {
  const group = new Group();
  // On top, the penthouse and its roof deck; up the south face, its glass elevator (`penthouse.ts`).
  const penthouse = createPenthouse();
  group.add(penthouse.group);
  const stone = ownClay("#3a2a5a", { prints: 0.08 });
  const forms: readonly (readonly [number, number, number])[] = [
    [3.2, 4, 2.2],
    [2.4, 6, 7.6],
    [1.7, 6, 13.4],
    [1.1, 6, 18.8],
  ];
  for (const [radius, tall, y] of forms) {
    const form = new Mesh(new CapsuleGeometry(radius, tall, 8, 24), stone);
    form.position.y = y;
    form.castShadow = true;
    group.add(form);
  }
  const rings: Mesh[] = [];
  for (let at = 0; at < 6; at += 1) {
    const lit = new Mesh(
      new TorusGeometry(3.6 - at * 0.45, 0.12, 8, 48),
      glow(at % 2 === 0 ? "#7ff0e0" : "#ff7ab0", 2),
    );
    lit.position.y = 3 + at * 3.4;
    lit.rotation.x = Math.PI / 2;
    group.add(lit);
    rings.push(lit);
  }
  const crown = new Mesh(
    new TorusGeometry(1.4, 0.25, 10, 40),
    glow("#f2c74a", 3),
  );
  crown.position.y = 23.5;
  group.add(crown);
  const name = paintedTexture(512, 128, (ink, w, h) => {
    ink.fillStyle = "#1a0a2a";
    ink.fillRect(0, 0, w, h);
    lettering(ink, "WW3 · GENESIS MANIA", w / 2, h / 2, 54, "#f2c74a");
  });
  const banner = new Mesh(
    new CylinderGeometry(3.7, 3.7, 1.3, 48, 1, true),
    new MeshBasicMaterial({
      color: "#ffffff",
      fog: false,
      map: name,
      side: DoubleSide,
    }),
  );
  banner.position.y = 10.5;
  group.add(banner);
  const base = new Mesh(
    new CylinderGeometry(5.2, 5.8, 0.5, 48),
    clay("#5a5468", { prints: 0.1 }),
  );
  base.position.y = 0.25;
  group.add(base);
  return {
    group,
    lift: penthouse.lift,
    update(time) {
      penthouse.update(time);
      rings.forEach((lit, at) => {
        lit.rotation.z = time * (0.3 + at * 0.1) * (at % 2 === 0 ? 1 : -1);
        lit.position.y = 3 + at * 3.4 + Math.sin(time * 0.8 + at) * 0.25;
      });
      crown.rotation.x = Math.PI / 2 + Math.sin(time * 0.6) * 0.3;
      crown.rotation.z = time * 0.7;
      banner.rotation.y = time * 0.15;
    },
  };
}
