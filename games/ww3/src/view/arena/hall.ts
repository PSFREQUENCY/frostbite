import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { lettering, paintedTexture } from "../canvas.ts";
import { clay, glow, metal } from "../clay.ts";
import { deck } from "./ring.ts";

// The hall round the ring: a night of purple and gold. A dome painted as a cosmic sky full of soft bokeh lights (the look of the cover
// art), raked stands, a barricade, the entrance ramp to a stage with the big screen (the titantron) over it, steel trusses of lights
// with their beams cutting down through the haze. The big screen shows the show's crest, or a wrestler's name and emblem as they come
// out.

export interface Hall {
  readonly group: Group;
  // What the big screen shows: a name and a line under it (null for the crest), in the given colours.
  show(title: string | null, line: string, colours: readonly [string, string]): void;
  update(time: number): void;
}

function skyTexture(): CanvasTexture | null {
  return paintedTexture(1024, 512, (ink, width, height) => {
    const sky = ink.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#0d0620");
    sky.addColorStop(0.45, "#2a0f4a");
    sky.addColorStop(0.75, "#5a1f6a");
    sky.addColorStop(1, "#1a0a2a");
    ink.fillStyle = sky;
    ink.fillRect(0, 0, width, height);
    let state = 31;
    const next = (): number => {
      state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
      return state / 2_147_483_648;
    };
    // Soft bokeh: blurred discs of warm and cool light.
    for (let at = 0; at < 140; at += 1) {
      const x = next() * width;
      const y = height * (0.15 + next() * 0.7);
      const r = 6 + next() * 26;
      const glowAt = ink.createRadialGradient(x, y, 0, x, y, r);
      const warm = next() > 0.45;
      glowAt.addColorStop(0, warm ? "rgba(255, 200, 120, 0.55)" : "rgba(170, 140, 255, 0.5)");
      glowAt.addColorStop(0.7, warm ? "rgba(255, 170, 90, 0.18)" : "rgba(120, 90, 255, 0.16)");
      glowAt.addColorStop(1, "rgba(0, 0, 0, 0)");
      ink.fillStyle = glowAt;
      ink.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let at = 0; at < 260; at += 1) {
      ink.fillStyle = `rgba(255, 245, 220, ${String(0.3 + next() * 0.6)})`;
      ink.fillRect(next() * width, next() * height * 0.6, 1.5, 1.5);
    }
  });
}

function screenTexture(title: string | null, line: string, colours: readonly [string, string]): CanvasTexture | null {
  return paintedTexture(512, 256, (ink, width, height) => {
    const back = ink.createLinearGradient(0, 0, width, height);
    back.addColorStop(0, "#1a0a2a");
    back.addColorStop(1, colours[0]);
    ink.fillStyle = back;
    ink.fillRect(0, 0, width, height);
    if (title === null) {
      lettering(ink, "WW3", width / 2, height / 2 - 18, 120, "#f2c74a");
      lettering(ink, line, width / 2, height / 2 + 72, 26, "#efe3c8");
      return;
    }
    lettering(ink, title, width / 2, height / 2 - 20, title.length > 14 ? 40 : 56, colours[1]);
    lettering(ink, line, width / 2, height / 2 + 48, 24, "#efe3c8");
  });
}

export function createHall(): Hall {
  const group = new Group();
  const sky = new Mesh(new SphereGeometry(60, 32, 16), new MeshBasicMaterial({ fog: false, map: skyTexture(), side: BackSide }));
  sky.position.y = 4;
  group.add(sky);
  const floor = new Mesh(new PlaneGeometry(80, 80), clay("#1a1022", { prints: 0.02, rim: 0 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -deck;
  floor.receiveShadow = true;
  group.add(floor);
  // Raked stands under the crowd, and the barricade round the ringside floor.
  const stands: BufferGeometry[] = [];
  for (let row = 0; row < 10; row += 1) {
    const distance = 7.2 + row * 1.05;
    for (const [x, z, w, d] of [
      [0, distance + 0.3, distance * 2 + 1.2, 1.05],
      [0, -distance - 0.3, distance * 2 + 1.2, 1.05],
      [distance + 0.3, 0, 1.05, distance * 2 + 1.2],
      [-distance - 0.3, 0, 1.05, distance * 2 + 1.2],
    ] as const) {
      const step = new BoxGeometry(w, 0.55, d);
      step.translate(x, -deck + row * 0.55 - 0.27, z);
      stands.push(step);
    }
  }
  const standMesh = new Mesh(mergeGeometries(stands) ?? new BufferGeometry(), clay("#2a1a3a", { prints: 0.03, rim: 0.05 }));
  standMesh.receiveShadow = true;
  group.add(standMesh);
  const rails: BufferGeometry[] = [];
  for (const [x, z, w, d] of [
    [0, 6.2, 12.4, 0.1],
    [6.2, 0, 0.1, 12.4],
    [-6.2, 0, 0.1, 12.4],
    [-4, -6.2, 4.4, 0.1],
    [4, -6.2, 4.4, 0.1],
  ] as const) {
    const rail = new BoxGeometry(w, 1.1, d);
    rail.translate(x, -deck + 0.55, z);
    rails.push(rail);
  }
  group.add(new Mesh(mergeGeometries(rails) ?? new BufferGeometry(), metal("#3a3f4a")));
  // The ramp from the stage to the ring, and the stage itself.
  const ramp = new Mesh(new BoxGeometry(2.4, 0.3, 9), clay("#2a1640", { prints: 0.02 }));
  ramp.position.set(0, -deck + 0.6, -8.6);
  ramp.rotation.x = -0.05;
  group.add(ramp);
  const stage = new Mesh(new BoxGeometry(12, 1.4, 4), clay("#1f0f33", { prints: 0.02 }));
  stage.position.set(0, -deck + 0.7, -14.5);
  group.add(stage);
  // The big screen.
  const screenMaterial = new MeshBasicMaterial({ fog: false, map: screenTexture(null, "THE MAIN EVENT", ["#3a1f5a", "#f2c74a"]) });
  const screen = new Mesh(new PlaneGeometry(9.6, 4.8), screenMaterial);
  screen.position.set(0, 4.6, -16.3);
  group.add(screen);
  const frame = new Mesh(new BoxGeometry(10.2, 5.4, 0.3), metal("#2a2a34"));
  frame.position.set(0, 4.6, -16.5);
  group.add(frame);
  // Trusses of lights over the ring, and their beams through the haze.
  const truss: BufferGeometry[] = [];
  for (const x of [-5, 5]) {
    const bar = new CylinderGeometry(0.12, 0.12, 14, 8);
    bar.rotateX(Math.PI / 2);
    bar.translate(x, 7.5, 0);
    truss.push(bar);
  }
  for (const z of [-5, 5]) {
    const bar = new CylinderGeometry(0.12, 0.12, 10, 8);
    bar.rotateZ(Math.PI / 2);
    bar.translate(0, 7.5, z);
    truss.push(bar);
  }
  group.add(new Mesh(mergeGeometries(truss) ?? new BufferGeometry(), metal("#3a3f4a")));
  const beams = new Group();
  const beamMaterial = new MeshBasicMaterial({
    blending: AdditiveBlending,
    color: "#ffd89a",
    depthWrite: false,
    opacity: 0.07,
    side: DoubleSide,
    transparent: true,
  });
  const purpleBeam = beamMaterial.clone();
  purpleBeam.color.set("#a07aff");
  for (const [x, z, purple] of [
    [-5, -5, false],
    [5, -5, true],
    [-5, 5, true],
    [5, 5, false],
    [0, -5, false],
    [0, 5, true],
  ] as const) {
    const beam = new Mesh(new ConeGeometry(1.6, 8.5, 18, 1, true), purple ? purpleBeam : beamMaterial);
    beam.position.set(x * 0.8, 7.5 - 4.25, z * 0.8);
    beam.rotation.set(-z * 0.035, 0, x * 0.035);
    beams.add(beam);
    const lamp = new Mesh(new CylinderGeometry(0.18, 0.24, 0.35, 10), glow(purple ? "#c4a8ff" : "#ffe2a8", 2.2));
    lamp.position.set(x, 7.3, z);
    beams.add(lamp);
  }
  group.add(beams);
  return {
    group,
    show(title, line, colours) {
      const old = screenMaterial.map;
      screenMaterial.map = screenTexture(title, line, colours);
      screenMaterial.needsUpdate = true;
      old?.dispose();
    },
    update(time) {
      beams.children.forEach((beam, index) => {
        if (index % 2 === 1) return;
        beam.rotation.y = Math.sin(time * 0.6 + index) * 0.4;
      });
    },
  };
}
