import {
  frontAngle,
  fronts,
  frontSpan,
  neighbourSpots,
  ring,
  rooms,
  type Front,
  type Where,
} from "../world/street.ts";

// The small map in the corner, as in Degen Dungeon: the whole ring of the town from above (every front round it with its sign, the
// park green, the plaza and its spire in the middle, the neighbours as dots), the fronts to head for ringed in pulsing gold, and the
// player as an arrow pointing the way they face; inside a store or the home, the room's plan with its counter or bed and the way out.

export interface Minimap {
  readonly root: HTMLCanvasElement;
  draw(
    where: Where,
    x: number,
    z: number,
    yaw: number,
    lit: readonly number[],
    time: number,
  ): void;
}

const size = 132;
const icons: Readonly<Record<Front["kind"], readonly string[]>> = {
  gym: ["🏋", "🥋", "📜", "💃"],
  home: ["🏠"],
  park: ["🌳"],
  shuttle: ["🚀"],
  store: ["☕", "🕹", "💎", "📼", "🔑"],
};
const tints: Readonly<Record<Front["kind"], string>> = {
  gym: "#8a3a3a",
  home: "#8a6a2a",
  park: "#2f7a36",
  shuttle: "#1f6a7a",
  store: "#5a3a8a",
};

export function createMinimap(): Minimap {
  const root = document.createElement("canvas");
  root.className = "minimap";
  root.width = size;
  root.height = size;
  root.setAttribute("aria-hidden", "true");
  const ink = root.getContext("2d");
  return {
    draw(where, x, z, yaw, lit, time) {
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
        const scale = (size / 2 - 6) / (ring.facade + 2);
        const at = (value: number): number => size / 2 + value * scale;
        const circle = (
          radius: number,
          colour: string,
          width: number,
        ): void => {
          ink.strokeStyle = colour;
          ink.lineWidth = width;
          ink.beginPath();
          ink.arc(size / 2, size / 2, radius * scale, 0, Math.PI * 2);
          ink.stroke();
        };
        circle(
          (ring.inner + ring.outer) / 2,
          "#3a3448",
          (ring.outer - ring.inner) * scale,
        );
        circle(ring.lane, "rgba(127, 240, 224, 0.5)", 1);
        ink.fillStyle = "#f2c74a";
        ink.beginPath();
        ink.arc(size / 2, size / 2, 2.5, 0, Math.PI * 2);
        ink.fill();
        const pulse = 0.5 + 0.5 * Math.sin(time * 5);
        fronts.forEach((front, index) => {
          const angle = frontAngle(index);
          const glowing = lit.includes(index);
          ink.strokeStyle = glowing
            ? `rgba(242, 199, 74, ${String(0.5 + pulse * 0.5)})`
            : tints[front.kind];
          ink.lineWidth = glowing ? 7 : 5;
          ink.beginPath();
          ink.arc(
            size / 2,
            size / 2,
            (ring.facade + 0.8) * scale,
            angle - frontSpan / 2,
            angle + frontSpan / 2,
          );
          ink.stroke();
          ink.font = "10px sans-serif";
          ink.fillText(
            icons[front.kind][front.which] ?? "•",
            at(Math.cos(angle) * (ring.facade - 3.5)),
            at(Math.sin(angle) * (ring.facade - 3.5)),
          );
        });
        ink.fillStyle = "#efe3c8";
        for (const [nx, nz] of neighbourSpots) {
          ink.beginPath();
          ink.arc(at(nx), at(nz), 2, 0, Math.PI * 2);
          ink.fill();
        }
        px = at(x);
        pz = at(z);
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
