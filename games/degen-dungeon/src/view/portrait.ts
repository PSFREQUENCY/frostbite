import {
  Color,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
} from "three";

import { heightOf, type Actor } from "./actor.ts";
import type { Stage } from "./stage.ts";

// A hero's face for the box they speak from (`page/deck.ts`): the hero themself, from the shoulders up, turned a little to one side, taken
// out of the city for as long as it takes to draw them and put straight back.
export type Portrait = (hero: number, pen: CanvasRenderingContext2D) => boolean;

// Where each hero's face is (a share of their height up) and how far off to stand to see all of it (their heights), where it is not
// where most have it: on all fours, under a big hat, between big shoulders.
const faces: Readonly<Record<number, readonly [number, number]>> = {
  0: [0.68, 1.5],
  1: [0.72, 1.6],
  2: [0.76, 1.4],
  3: [0.8, 1.25],
  4: [0.8, 1.2],
  10: [0.79, 1.12],
  11: [0.83, 1.02],
};

export function createPortrait(stage: Stage, cast: readonly Actor[]): Portrait {
  const scene = new Scene();
  scene.background = new Color("#1b2350");
  const sun = new DirectionalLight("#fff1dc", 3.2);
  sun.position.set(1.4, 2.6, 2.4);
  const rim = new DirectionalLight("#38e8ff", 2.4);
  rim.position.set(-2, 1.4, -2);
  scene.add(sun, rim, new HemisphereLight("#cfe0ff", "#3a2c52", 1.6));
  const camera = new PerspectiveCamera(24, 1, 0.1, 30);
  return (hero, pen) => {
    const actor = cast[hero];
    // (A guest is not there to be drawn till their pictures are read.)
    if (actor === undefined || !actor.ready()) return false;
    const { root } = actor;
    const home = root.parent;
    const was = {
      at: root.position.clone(),
      seen: root.visible,
      size: root.scale.clone(),
      turn: root.quaternion.clone(),
    };
    scene.add(root);
    root.visible = true;
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0.35, 0);
    root.scale.setScalar(1);
    const tall = heightOf(hero);
    const [high, far] = faces[hero] ?? [0.86, 1.18];
    camera.position.set(0, tall * (high + 0.06), tall * far);
    camera.lookAt(0, tall * high, 0);
    camera.updateMatrixWorld(true);
    const side = pen.canvas.width;
    const drawn = stage.snap(scene, camera, side);
    if (home === null) scene.remove(root);
    else home.add(root);
    root.position.copy(was.at);
    root.quaternion.copy(was.turn);
    root.scale.copy(was.size);
    root.visible = was.seen;
    if (drawn === null) return false;
    const picture = pen.createImageData(side, side);
    // (Read from the bottom up, and in light rather than in what a screen shows.)
    for (let y = 0; y < side; y += 1)
      for (let x = 0; x < side; x += 1) {
        const [from, to] = [
          ((side - 1 - y) * side + x) * 4,
          (y * side + x) * 4,
        ];
        for (let c = 0; c < 3; c += 1)
          picture.data[to + c] = 255 * ((drawn[from + c] ?? 0) / 255) ** 0.4545;
        picture.data[to + 3] = 255;
      }
    pen.putImageData(picture, 0, 0);
    return true;
  };
}
