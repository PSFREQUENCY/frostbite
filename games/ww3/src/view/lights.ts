import {
  AmbientLight,
  DirectionalLight,
  HemisphereLight,
  SpotLight,
  type Scene,
} from "three";

import type { Quality } from "./quality.ts";

// The show's light: a sky of violet over a warm floor, a warm key that casts the shadows over all three rings, a violet rim, a cool
// teal fill, and a spot on the main ring.
export function addLights(scene: Scene, quality: Quality): void {
  scene.add(new HemisphereLight("#b9a6ff", "#3a1a28", 1.15));
  scene.add(new AmbientLight("#4a3a6a", 0.4));
  const key = new DirectionalLight("#ffe3b0", 2.2);
  key.position.set(-5, 11, 7);
  key.castShadow = quality.shadows > 0;
  key.shadow.mapSize.set(
    Math.max(512, quality.shadows),
    Math.max(512, quality.shadows),
  );
  for (const side of ["left", "bottom"] as const) key.shadow.camera[side] = -9;
  for (const side of ["right", "top"] as const) key.shadow.camera[side] = 9;
  key.shadow.bias = -0.0008;
  scene.add(key);
  const rim = new DirectionalLight("#c9a8ff", 1.4);
  rim.position.set(4, 6, -9);
  scene.add(rim);
  const fill = new DirectionalLight("#7ff0e0", 0.55);
  fill.position.set(8, 3, 2);
  scene.add(fill);
  const spot = new SpotLight("#fff0d0", 9, 26, 0.6, 0.7, 1.4);
  spot.position.set(0, 10, -1);
  spot.target.position.set(0, 0, -3);
  scene.add(spot, spot.target);
}
