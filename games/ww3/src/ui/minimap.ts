import {
  court,
  courts,
  doorAt,
  fronts,
  neighbourSpots,
  plaza,
  rooms,
  type Front,
  type Where,
} from "../world/street.ts";
import { avenueHalf } from "../world/town-map.ts";

// The small map in the corner, as in Degen Dungeon: the town round the player from above, north up (the plaza and its spire, the ring
// road, the avenues, each district's court in its own colour with an icon at every door, the neighbours as dots), the doors to head for
// ringed in pulsing gold (a gold mark on the rim when one is off the map), and the player as an arrow pointing the way they face; inside
// a store or the home, the room's plan with its counter or bed and the way out.

export interface Minimap {
  readonly root: HTMLCanvasElement;
  draw(
    where: Where,
    x: number,
    z: number,
    yaw: number,
    lit: readonly number[],
    time: number,
    // The way to where the player is heading, glowing on the map.
    path?: readonly (readonly [number, number])[],
  ): void;
}

export const mapSize = 132;
const size = mapSize;
// Pixels a metre in town, north up, the player in the middle.
export const mapScale = 1.45;

// Where in town a point of the map is (canvas pixels from its corner), the player standing at (x, z).
export const mapToTown = (
  px: number,
  py: number,
  x: number,
  z: number,
): readonly [number, number] => [
  x + (px - size / 2) / mapScale,
  z + (py - size / 2) / mapScale,
];
const icons: Readonly<Record<Front["kind"], readonly string[]>> = {
  gym: ["🏋", "🥋", "📜", "💃"],
  home: [
    "🌾",
    "🏭",
    "🏨",
    "🏙",
    "🕳",
    "🏝",
    "⛵",
    "🌵",
    "🐸",
    "🪑",
    "🔐",
    "🌲",
    "📣",
  ],
  park: ["🌳", "🤼", "🛹"],
  metro: ["🚇"],
  shuttle: ["🚀"],
  store: ["☕", "🕹", "💎", "📼", "🔑"],
  trail: ["⛰"],
};
// Downtown, the Strip, the Waterfront, the Parkland, the Farmland and the Undercity.
const districtTints = [
  "#4a3f6a",
  "#6a2f5a",
  "#2f5a6a",
  "#2f6a3a",
  "#6a5a2f",
  "#2a2a40",
];
const tints: Readonly<Record<Front["kind"], string>> = {
  gym: "#8a3a3a",
  home: "#8a6a2a",
  metro: "#2a5a8a",
  park: "#2f7a36",
  shuttle: "#1f6a7a",
  store: "#5a3a8a",
  trail: "#7a5a3a",
};

export function createMinimap(): Minimap {
  const root = document.createElement("canvas");
  root.className = "minimap";
  root.width = size;
  root.height = size;
  root.setAttribute("aria-hidden", "true");
  const ink = root.getContext("2d");
  return {
    draw(where, x, z, yaw, lit, time, path = []) {
      if (ink === null) return;
      ink.clearRect(0, 0, size, size);
      ink.fillStyle = "rgba(18, 8, 43, 0.85)";
      ink.beginPath();
      ink.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      ink.fill();
      ink.textAlign = "center";
      ink.textBaseline = "middle";
      let px: number;
      let pz: number;
      if (where === "town") {
        // North up, the player in the middle, a little over forty metres each way.
        const scale = mapScale;
        const at = (value: number, from: number): number =>
          size / 2 + (value - from) * scale;
        const ax = (value: number): number => at(value, x);
        const az = (value: number): number => at(value, z);
        ink.save();
        ink.beginPath();
        ink.arc(size / 2, size / 2, size / 2 - 2, 0, Math.PI * 2);
        ink.clip();
        ink.lineCap = "round";
        ink.strokeStyle = "#3a3448";
        ink.lineWidth = avenueHalf * 2 * scale;
        for (const one of courts) {
          ink.beginPath();
          ink.moveTo(ax(0), az(0));
          ink.lineTo(ax(one.x), az(one.z));
          ink.stroke();
        }
        ink.fillStyle = "#3a3448";
        ink.beginPath();
        ink.arc(ax(0), az(0), plaza.edge * scale, 0, Math.PI * 2);
        ink.fill();
        ink.strokeStyle = "rgba(127, 240, 224, 0.55)";
        ink.lineWidth = 1;
        ink.beginPath();
        ink.arc(ax(0), az(0), plaza.ring * scale, 0, Math.PI * 2);
        ink.stroke();
        courts.forEach((one, index) => {
          ink.fillStyle = districtTints[index] ?? "#3a3448";
          ink.beginPath();
          ink.arc(ax(one.x), az(one.z), court.walk * scale, 0, Math.PI * 2);
          ink.fill();
        });
        ink.fillStyle = "#f2c74a";
        ink.beginPath();
        ink.arc(ax(0), az(0), plaza.spire * scale, 0, Math.PI * 2);
        ink.fill();
        const pulse = 0.5 + 0.5 * Math.sin(time * 5);
        ink.font = "10px sans-serif";
        fronts.forEach((front, index) => {
          const [dx, dz] = doorAt(index);
          ink.fillStyle = tints[front.kind];
          ink.beginPath();
          ink.arc(ax(dx), az(dz), 5.5, 0, Math.PI * 2);
          ink.fill();
          if (lit.includes(index)) {
            ink.strokeStyle = `rgba(242, 199, 74, ${String(0.5 + pulse * 0.5)})`;
            ink.lineWidth = 2.5;
            ink.stroke();
          }
          ink.fillText(icons[front.kind][front.which] ?? "🏠", ax(dx), az(dz));
        });
        if (path.length > 0) {
          ink.strokeStyle = `rgba(242, 199, 74, ${String(0.55 + pulse * 0.45)})`;
          ink.lineWidth = 3;
          ink.setLineDash([5, 4]);
          ink.lineDashOffset = -time * 14;
          ink.beginPath();
          ink.moveTo(ax(x), az(z));
          for (const [px, pz] of path) ink.lineTo(ax(px), az(pz));
          ink.stroke();
          ink.setLineDash([]);
        }
        ink.fillStyle = "#efe3c8";
        for (const [nx, nz] of neighbourSpots) {
          ink.beginPath();
          ink.arc(ax(nx), az(nz), 2, 0, Math.PI * 2);
          ink.fill();
        }
        ink.restore();
        // Somewhere to go beyond the edge: a gold mark on the rim the way it lies.
        for (const index of lit) {
          const [dx, dz] = doorAt(index);
          const far = Math.hypot(dx - x, dz - z);
          if (far * scale < size / 2 - 8) continue;
          const angle = Math.atan2(dz - z, dx - x);
          ink.fillStyle = `rgba(242, 199, 74, ${String(0.6 + pulse * 0.4)})`;
          ink.beginPath();
          ink.arc(
            size / 2 + Math.cos(angle) * (size / 2 - 6),
            size / 2 + Math.sin(angle) * (size / 2 - 6),
            4,
            0,
            Math.PI * 2,
          );
          ink.fill();
        }
        px = size / 2;
        pz = size / 2;
      } else {
        const box = rooms[where];
        const scale = (size - 30) / (box.maxX - box.minX);
        const middle = (box.minZ + box.maxZ) / 2;
        const across = (value: number): number => size / 2 + value * scale;
        const down = (value: number): number =>
          size / 2 + (value - middle) * scale;
        ink.fillStyle = "#3a3448";
        ink.fillRect(
          across(box.minX),
          down(box.minZ),
          (box.maxX - box.minX) * scale,
          (box.maxZ - box.minZ) * scale,
        );
        ink.font = "13px sans-serif";
        if (where === "store") ink.fillText("🛎", across(2.6), down(-1.6));
        else ink.fillText("🛏", across(-4), down(-1.1));
        ink.fillText("🚪", across(0), down(box.maxZ + 0.5));
        px = across(x);
        pz = down(z);
      }
      // The player: an arrow the way they face.
      const dx = Math.sin(yaw);
      const dz = Math.cos(yaw);
      ink.fillStyle = "#f2c74a";
      ink.strokeStyle = "#120822";
      ink.lineWidth = 1;
      ink.beginPath();
      ink.moveTo(px + dx * 7, pz + dz * 7);
      ink.lineTo(px - dx * 4 + dz * 4, pz - dz * 4 - dx * 4);
      ink.lineTo(px - dx * 4 - dz * 4, pz - dz * 4 + dx * 4);
      ink.closePath();
      ink.fill();
      ink.stroke();
    },
    root,
  };
}
