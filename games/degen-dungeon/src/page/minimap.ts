import { questAt } from "../quest.ts";
import { block, island, lots } from "../rules/constants.ts";
import { openTo, spots } from "../rules/places.ts";
import type { DayState } from "../rules/types.ts";
import { venues } from "../rules/venues.ts";
import { boroughs } from "../rules/world.ts";
import { colour, onMap } from "../screen/flat.ts";

// The round map in the corner of the picture: the streets about the hero from above, north up, the hero an arrow at its middle pointing
// the way they go, what is open as dots, whoever is after them, and where to go next as a glowing mark, on the rim while it is further off.
export interface Minimap {
  render(day: DayState | null): void;
}
// How far it shows from the hero (centimetres), and how fine it is drawn.
const reach = 6_500;
const size = 256;
const middle = size / 2;
const scale = middle / reach;
const ink = {
  hero: "#fff3d0",
  land: "#2b3350",
  park: "#2c6b4a",
  roof: "#465589",
  sea: "#0d3b5c",
} as const;

export function createMinimap(stage: HTMLElement): Minimap {
  const canvas = stage.ownerDocument.createElement("canvas");
  canvas.className = "minimap";
  canvas.width = canvas.height = size;
  canvas.hidden = true;
  canvas.setAttribute("aria-hidden", "true");
  stage.append(canvas);
  const pen = canvas.getContext("2d");
  const last = { tick: -1, turn: 0, x: 0, z: 0 };
  const draw = (pen: CanvasRenderingContext2D, day: DayState): void => {
    const toX = (x: number): number => middle + (x - day.x) * scale;
    const toY = (z: number): number => middle + (z - day.z) * scale;
    const dot = (tint: string, x: number, z: number, r: number): void => {
      pen.fillStyle = tint;
      pen.beginPath();
      pen.arc(toX(x), toY(z), r, 0, Math.PI * 2);
      pen.fill();
    };
    const slab = (
      tint: string,
      [x, z]: readonly [number, number],
      [w, h]: readonly [number, number],
      round: number,
    ): void => {
      pen.fillStyle = tint;
      pen.beginPath();
      pen.roundRect(toX(x), toY(z), w * scale, h * scale, round);
      pen.fill();
    };
    pen.clearRect(0, 0, size, size);
    pen.save();
    pen.beginPath();
    pen.arc(middle, middle, middle - 3, 0, Math.PI * 2);
    pen.clip();
    pen.fillStyle = ink.sea;
    pen.fillRect(0, 0, size, size);
    slab(ink.land, [0, 0], [island, island], 10);
    boroughs.forEach((_, borough) => {
      const west = block * (borough % 3);
      const north = block * Math.floor(borough / 3);
      lots.forEach(([x0, x1], across) => {
        lots.forEach(([z0, z1], down) => {
          const green = borough === 2 && across * down === 0;
          slab(
            green ? ink.park : ink.roof,
            [west + x0, north + z0],
            [x1 - x0, z1 - z0],
            7,
          );
        });
      });
    });
    for (const venue of venues)
      dot("#6f82c9", venue.middle.x, venue.middle.z, 1_500 * scale);
    for (const spot of spots)
      if (onMap(spot) && openTo(spot, day))
        dot(
          spot.kind === "letter" ? colour.letter : colour.spot,
          spot.x,
          spot.z,
          3.6,
        );
    for (const [chaser, tint] of [
      [day.cop, colour.cop],
      [day.tux, colour.tux],
      [day.vests, colour.vests],
      [day.thief, colour.thief],
    ] as const)
      if (chaser !== null) dot(tint, chaser.x, chaser.z, 8);
    const goal = questAt(day);
    if (goal !== null) {
      const [dx, dz] = [goal.x - day.x, goal.z - day.z];
      // Off the edge of the map, it waits on the rim.
      const pull = Math.min(1, (reach * 0.86) / Math.hypot(dx, dz, 1));
      const [x, z] = [day.x + dx * pull, day.z + dz * pull];
      const swell = 4 * Math.sin(day.tick / 5);
      pen.globalAlpha = 0.4;
      dot(colour.quest, x, z, 19 + swell);
      pen.globalAlpha = 1;
      dot("#ffffff", x, z, 11);
      dot(colour.quest, x, z, 8);
    }
    pen.restore();
    // The hero, over everything.
    pen.save();
    pen.translate(middle, middle);
    pen.rotate(last.turn);
    pen.beginPath();
    pen.moveTo(0, -17);
    pen.lineTo(12, 13);
    pen.lineTo(0, 7);
    pen.lineTo(-12, 13);
    pen.closePath();
    pen.fillStyle = ink.hero;
    pen.strokeStyle = "#141a2e";
    pen.lineWidth = 4;
    pen.stroke();
    pen.fill();
    pen.restore();
  };
  return {
    render(day) {
      canvas.hidden = pen === null || day === null;
      if (day === null || pen === null || day.tick === last.tick) return;
      const [dx, dz] = [day.x - last.x, day.z - last.z];
      // (A jump from one place to another points nowhere.)
      const gone = Math.hypot(dx, dz);
      if (gone > 2 && gone < 400) last.turn = Math.atan2(dx, -dz);
      Object.assign(last, { tick: day.tick, x: day.x, z: day.z });
      draw(pen, day);
    },
  };
}
