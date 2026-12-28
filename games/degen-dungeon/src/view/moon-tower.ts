import { Group, Mesh, TorusGeometry } from "three";

import { skins } from "./glass.ts";
import { createLoft, type Level, type Section } from "./loft.ts";
import { u, v } from "./tower-designs.ts";

// Moon Tower, the tallest thing on the island: three glass lobes twisting a third of a turn round each other as they rise 136 metres
// and narrow, white fins down each lobe, neon down each groove, and at the top a white halo ring that holds the moon. Built about its own
// middle, so it stands wherever it is put.
const height = 136;
const lobes: Section = (angle) => {
  const r = 7.2 * (1 + 0.2 * Math.cos(3 * angle));
  return [r * Math.cos(angle), r * Math.sin(angle)];
};

export function buildMoonTower(): Group {
  const root = new Group();
  root.name = "moon-tower";
  const glass = createLoft();
  const shell = createLoft();
  const neon = createLoft();
  const rows = 34;
  const levels: Level[] = Array.from({ length: rows + 1 }, (_, k) => {
    const t = k / rows;
    return {
      ox: 0,
      oz: 0,
      scale: 1.15 - 0.55 * t ** 1.4,
      turn: t * ((Math.PI * 2) / 3),
      y: t * height - height / 2,
    };
  });
  glass.sweep(0, 0, lobes, levels, "#dff4ff", u, v, 48);
  for (let k = 0; k < 3; k += 1) {
    const lobe = (k * Math.PI * 2) / 3;
    shell.ribbon(0, 0, lobes, levels, () => lobe, 1.2, 0.2, "#eef1f4");
    neon.ribbon(
      0,
      0,
      lobes,
      levels,
      () => lobe + Math.PI / 3,
      0.5,
      0.1,
      "#5beac6",
    );
  }
  shell.cap(
    0,
    0,
    lobes,
    levels.at(-1) ?? { ox: 0, oz: 0, scale: 0.6, turn: 0, y: height / 2 },
    true,
    "#eef1f4",
  );
  const all = skins();
  for (const [loft, skin, name] of [
    [glass, all.glass, "moon-tower-glass"],
    [shell, all.shell, "moon-tower-shell"],
    [neon, all.neon, "moon-tower-neon"],
  ] as const) {
    const mesh = new Mesh(loft.geometry(), skin);
    mesh.name = name;
    root.add(mesh);
  }
  const halo = new Mesh(new TorusGeometry(9.5, 0.7, 10, 48), all.shell);
  halo.name = "moon-halo";
  halo.rotation.x = Math.PI / 2;
  halo.position.y = height / 2 + 5.7;
  root.add(halo);
  return root;
}
