import { BoxGeometry, BufferGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshToonMaterial, RepeatWrapping } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { doorAt, ladderAt } from "../../rules/match/attack.ts";
import { paintedTexture } from "../canvas.ts";
import { metal } from "../clay.ts";
import { apronHalf } from "./ring.ts";

// What a stipulation brings into the ring: a steel ladder standing where the rules put it, with the prize hanging over it; or a cage of
// chain-link round the whole ring with its door on the entrance side.

export interface Props {
  readonly group: Group;
  // Which stipulation's things to show: 2 a ladder, 3 a cage (as the rules number them), anything else nothing.
  set(stip: number): void;
}

function ladder(): Group {
  const group = new Group();
  const parts: BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const rail = new BoxGeometry(0.07, 2.9, 0.07);
    rail.translate(side * 0.3, 1.45, 0);
    parts.push(rail);
  }
  for (let rung = 0; rung < 9; rung += 1) {
    const step = new CylinderGeometry(0.025, 0.025, 0.6, 8);
    step.rotateZ(Math.PI / 2);
    step.translate(0, 0.3 + rung * 0.3, 0);
    parts.push(step);
  }
  const mesh = new Mesh(mergeGeometries(parts) ?? new BufferGeometry(), metal("#c8ccd4"));
  mesh.castShadow = true;
  group.add(mesh);
  // The prize: a briefcase of gold hanging over the ladder.
  const prize = new Mesh(new BoxGeometry(0.5, 0.36, 0.14), metal("#f2c74a"));
  prize.position.y = 3.4;
  group.add(prize);
  group.position.set(ladderAt[0] / 1_000, 0, ladderAt[1] / 1_000);
  return group;
}

function cage(): Group {
  const group = new Group();
  const texture = paintedTexture(128, 128, (ink, width, height) => {
    ink.clearRect(0, 0, width, height);
    ink.strokeStyle = "#c8ccd4";
    ink.lineWidth = 6;
    for (let at = -height; at < width + height; at += 32) {
      ink.beginPath();
      ink.moveTo(at, 0);
      ink.lineTo(at + height, height);
      ink.moveTo(at + height, 0);
      ink.lineTo(at, height);
      ink.stroke();
    }
  });
  if (texture !== null) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(9, 5);
  }
  const mesh = new MeshToonMaterial({ alphaTest: 0.4, color: "#ffffff", map: texture, side: DoubleSide, transparent: true });
  const half = apronHalf - 0.2;
  for (const [x, z, turn] of [
    [0, half, 0],
    [half, 0, Math.PI / 2],
    [-half, 0, Math.PI / 2],
  ] as const) {
    const wall = new Mesh(new BoxGeometry(half * 2, 4.4, 0.02), mesh);
    wall.position.set(x, 2.2 - 0.1, z);
    wall.rotation.y = turn;
    group.add(wall);
  }
  // The entrance side has a door in its middle.
  for (const side of [-1, 1]) {
    const wall = new Mesh(new BoxGeometry(half - 0.6, 4.4, 0.02), mesh);
    wall.position.set(side * (half / 2 + 0.3), 2.1, -half);
    group.add(wall);
  }
  const door = new Mesh(new BoxGeometry(1.2, 2.2, 0.02), mesh);
  door.position.set(doorAt[0] / 1_000, 3.2, -half);
  group.add(door);
  const frames: BufferGeometry[] = [];
  for (const cx of [-1, 1])
    for (const cz of [-1, 1]) {
      const pole = new CylinderGeometry(0.05, 0.05, 4.6, 8);
      pole.translate(cx * half, 2.2, cz * half);
      frames.push(pole);
    }
  group.add(new Mesh(mergeGeometries(frames) ?? new BufferGeometry(), metal("#6e7480")));
  return group;
}

export function createProps(): Props {
  const group = new Group();
  const stood = ladder();
  const walls = cage();
  group.add(stood, walls);
  stood.visible = false;
  walls.visible = false;
  return {
    group,
    set(stip) {
      stood.visible = stip === 2;
      walls.visible = stip === 3;
    },
  };
}
