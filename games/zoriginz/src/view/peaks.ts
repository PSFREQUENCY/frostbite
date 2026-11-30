import {
  AdditiveBlending,
  BufferAttribute,
  CircleGeometry,
  Color,
  DataTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  type BufferGeometry,
} from "three";

import { peakNames } from "../rules/constants.ts";
import { archonLight } from "../screen/palette.ts";
import {
  chunkSize,
  groundAt,
  spireCentre,
  spireHeight,
  spireRadius,
} from "./space.ts";

// The Three Archon Peaks: needle spires 820 metres high, each at its true place in the world, so from anywhere they stand on the horizon at
// their real bearings and grow as the wanderer walks toward them. Each is a twisted column of rock in its Archon's stone (black glass,
// charred red, moss-dark), snow above its waist, a ring of cloud it pierces, and a crown that burns in its Archon's light and blooms. A
// climb goes up its face a band at a time, from ledge to ledge, to the plateau at its top where the Archon waits.
const stones = ["#1c1a24", "#3a2420", "#1e3029"] as const;
export const ledgeHeights = [0, 0.08, 0.2, 0.35, 0.52, 0.7, 1] as const;
const plateau = 24;

// The spire's radius at a height (metres), the plateau at the top included.
export function spireRadiusAt(height: number): number {
  const rise = Math.min(1, Math.max(0, height / spireHeight));
  return Math.max(rise > 0.97 ? plateau : 0, spireRadius * (1 - rise) ** 1.35);
}

function spireGeometry(peak: number): BufferGeometry {
  const radial = 56;
  const rings = 72;
  const geometry = new PlaneGeometry(1, 1, radial, rings);
  const position = geometry.getAttribute("position");
  const colours = new Float32Array(position.count * 3);
  const rock = new Color(stones[peak] ?? stones[0]);
  const snow = new Color("#eef2f8");
  const colour = new Color();
  for (let index = 0; index < position.count; index += 1) {
    const u = position.getX(index) + 0.5;
    const v = position.getY(index) + 0.5;
    const height = v * spireHeight;
    const angle = u * Math.PI * 2 + v * (1.2 + peak * 0.4);
    const ridge =
      1 +
      0.16 * Math.sin(angle * 7 + v * 9) +
      0.07 * Math.sin(angle * 19 - v * 23);
    const radius = spireRadiusAt(height) * ridge;
    position.setXYZ(
      index,
      Math.cos(angle) * radius,
      height,
      Math.sin(angle) * radius,
    );
    colour.copy(rock).offsetHSL(0, 0, 0.04 * Math.sin(angle * 13 + v * 31));
    const snowy = Math.min(
      1,
      Math.max(0, (v - 0.48 + 0.08 * Math.sin(angle * 5)) * 6),
    );
    colour.lerp(
      snow,
      snowy * (0.55 + 0.45 * Math.abs(Math.sin(angle * 3 + v * 17))),
    );
    colours.set([colour.r, colour.g, colour.b], index * 3);
  }
  geometry.setAttribute("color", new BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

// A soft round glow, as data (the frame can load no image): white at the middle, clear at the edge.
export function glowTexture(size = 64): DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1) {
      const reach =
        Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2);
      const alpha = Math.max(0, 1 - reach) ** 2;
      data.set([255, 255, 255, Math.round(alpha * 255)], (y * size + x) * 4);
    }
  const texture = new DataTexture(data, size, size);
  texture.needsUpdate = true;
  return texture;
}

export interface Peaks {
  readonly group: Group;
  // Moves the spires so they stand where they are, seen from the centre chunk (cx, cy).
  place(cx: number, cy: number): void;
  readonly spires: readonly Group[];
}

export function createPeaks(seed: number): Peaks {
  const group = new Group();
  const glow = glowTexture();
  const spires = peakNames.map((_, peak) => {
    const spire = new Group();
    spire.name = `spire-${String(peak)}`;
    const rock = new Mesh(
      spireGeometry(peak),
      new MeshStandardMaterial({
        flatShading: false,
        roughness: peak === 0 ? 0.35 : 0.85,
        vertexColors: true,
      }),
    );
    rock.castShadow = true;
    rock.receiveShadow = true;
    const light = archonLight[peak]?.mist ?? "#ffffff";
    const crown = new Mesh(
      new SphereGeometry(14, 16, 12),
      new MeshBasicMaterial({ color: new Color(light).multiplyScalar(6) }),
    );
    crown.position.y = spireHeight + 18;
    const halo = new Sprite(
      new SpriteMaterial({
        blending: AdditiveBlending,
        color: light,
        depthWrite: false,
        map: glow,
        opacity: 0.85,
      }),
    );
    halo.scale.setScalar(260);
    halo.position.y = spireHeight + 30;
    halo.name = "halo";
    const top = new Mesh(
      new CircleGeometry(plateau, 24),
      new MeshStandardMaterial({ color: "#d9dde6", roughness: 0.6 }),
    );
    top.rotation.x = -Math.PI / 2;
    top.position.y = spireHeight - 1;
    const cloud = new Mesh(
      new PlaneGeometry(900, 900),
      new MeshBasicMaterial({
        color: "#ffffff",
        depthWrite: false,
        fog: true,
        map: glow,
        opacity: 0.5,
        transparent: true,
      }),
    );
    cloud.rotation.x = -Math.PI / 2;
    cloud.position.y = spireHeight * 0.58;
    spire.add(rock, top, crown, halo, cloud);
    group.add(spire);
    return spire;
  });
  return {
    group,
    place(cx, cy) {
      spires.forEach((spire, peak) => {
        const centre = spireCentre(seed, peak);
        spire.position.set(
          centre.x - cx * chunkSize,
          groundAt(seed, centre.x, centre.z) - 2,
          centre.z - cy * chunkSize,
        );
      });
    },
    spires,
  };
}

// Where a wanderer stands at a band of a peak's climb, in metres from the rules' origin (the summit is the plateau's middle).
export function ledgeOf(seed: number, peak: number, band: number): Vector3 {
  const centre = spireCentre(seed, peak);
  const base = groundAt(seed, centre.x, centre.z) - 2;
  const rise = ledgeHeights[Math.max(0, Math.min(6, band))] ?? 0;
  const height = rise * spireHeight;
  if (band >= 6) return new Vector3(centre.x, base + spireHeight, centre.z);
  const toward = Math.atan2(-centre.z, -centre.x) + band * 1.15;
  const radius = spireRadiusAt(height) * 1.12 + 2;
  return new Vector3(
    centre.x + Math.cos(toward) * radius,
    base + height + 1,
    centre.z + Math.sin(toward) * radius,
  );
}
