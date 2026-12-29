import { Mesh, MeshStandardMaterial, type Scene } from "three";

// Everything solid in the city catches the sun's shadows, and all but the ground and the skyline casts its own.
const still = [
  "ground",
  "sea",
  "pavements",
  "tower-glass",
  "tower-neon",
  "tower-shell",
];
export function shade(scene: Scene): void {
  scene.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const looks: unknown[] = Array.isArray(part.material)
      ? part.material
      : [part.material];
    if (
      !looks.every(
        (look) => look instanceof MeshStandardMaterial && !look.transparent,
      )
    )
      return;
    part.receiveShadow = true;
    part.castShadow = !still.includes(part.name);
  });
}
