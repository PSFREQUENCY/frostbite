import {
  CanvasTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";

import { tillCap, tillOf } from "../rules/business.ts";
import { evicted } from "../rules/lofts.ts";
import { lofts, type Room } from "../rules/rooms.ts";
import type { DayState } from "../rules/types.ts";
import { frameOf, front, standIn } from "./shop-frame.ts";
import type { Piece } from "./shop-furniture.ts";
import { many } from "./kit/kit.ts";

// The hero's own loft, as the rules have it today (`rules/lofts.ts`; the room and its living room are `shops.ts`'s): the bed at the back
// facing the door and the freezer by the kitchen counter, or, once the landlord has put them out, the mattress, the freezer, the lamp and
// a stack of boxes on the pavement by the door. The upgrades bought stand where they belong: a patio of decking, chairs and a sunshade
// under string lights beside the door, a balcony with a glass rail and a lit window on the floor above, and on the roof the top floor's
// glass room with the view of the city. On the desk by the door, the laptop that runs the hero's shop shows what is in its till, live,
// with a bar that fills toward a full till.
export interface Lofts {
  readonly root: Group;
  show(day: DayState | null): void;
}

// What each part of a loft is made of: a modelled thing, where in the room's own frame, which way it faces and its paint.
const roof = 10.66;
const parts: Readonly<Record<string, readonly Piece[]>> = {
  balcony: [["balcony", 5.6, front - 0.02, "f", "#ffffff", 6.6]],
  bed: [
    ["bed", 5, 1.55, "f", "#5b56a8"],
    ["fridge", 10.55, 0.5],
  ],
  patio: [["patio", 9, front + 1.62, "f", "#d8432f"]],
  // Put out on the pavement: the mattress, the fridge, boxes, the lamp and a rolled rug.
  pile: [["pile", 3, front + 1.7]],
  view: [
    ["penthouse", 5.6, 6.2, "f", "#ffffff", roof],
    ["telescope", 9.6, 10.6, "f", "#ffffff", roof + 0.14],
  ],
};

export function buildLofts(): Lofts {
  const root = new Group();
  root.name = "lofts";
  let built: Room | null = null;
  // The laptop's screen, drawn again whenever the till's number changes.
  const canvas =
    typeof document === "undefined" ? null : document.createElement("canvas");
  const pen = canvas?.getContext("2d") ?? null;
  const screen = new Mesh(
    new PlaneGeometry(0.46, 0.29),
    new MeshBasicMaterial({ color: "#0b0d18" }),
  );
  screen.name = "till-screen";
  if (canvas !== null) {
    canvas.width = 256;
    canvas.height = 160;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    screen.material.map = texture;
    screen.material.color.set("#ffffff");
  }
  root.add(screen);
  let drawn = -1;
  const draw = (till: number): void => {
    if (till === drawn || pen === null || canvas === null) return;
    drawn = till;
    pen.fillStyle = "#0b0d18";
    pen.fillRect(0, 0, 256, 160);
    pen.fillStyle = "#5beac6";
    pen.font = '26px "Bebas Neue", sans-serif';
    pen.fillText("MY SHOP · SALES", 14, 36);
    pen.fillStyle = "#ffd166";
    pen.font = '46px "Bungee", sans-serif';
    pen.fillText(`${till.toLocaleString("en-US")} DUN`, 14, 96);
    pen.fillStyle = "#22304d";
    pen.fillRect(14, 120, 228, 22);
    pen.fillStyle = "#3fae6b";
    pen.fillRect(14, 120, Math.round((228 * till) / tillCap), 22);
    if (screen.material.map !== null) screen.material.map.needsUpdate = true;
  };
  const groups = ["bed", "pile", "patio", "balcony", "view"].map((name) => {
    const group = new Group();
    group.name = `loft-${name}`;
    root.add(group);
    return group;
  });
  const [inside, kerb, terrace, upstairs, top] = groups;
  const furnish = (room: Room): void => {
    const { toX, toZ } = frameOf(room);
    for (const group of groups) {
      group.clear();
      for (const [model, u, w, facing, colour, y] of parts[
        group.name.slice(5)
      ] ?? [])
        group.add(
          many(
            model,
            [[standIn(room, u, w, facing, y), colour ?? "#ffffff"]],
            true,
          ),
        );
    }
    // On the laptop's screen, leaning back as it does, facing the chair.
    screen.position.set(toX(9.7), 0.935, toZ(9.7 + 0.108));
    screen.rotation.set(-0.12, room.north ? 0 : Math.PI, 0, "YXZ");
    built = room;
  };
  return {
    root,
    show(day) {
      const room = day === null ? undefined : lofts[day.hero];
      root.visible = day !== null && room !== undefined;
      if (day === null || room === undefined) return;
      if (built !== room) furnish(room);
      draw(tillOf(day));
      const out = evicted(day);
      for (const [group, shown] of [
        [inside, !out],
        [kerb, out],
        [terrace, day.loft >= 1],
        [upstairs, day.loft >= 2],
        [top, day.loft >= 3],
      ] as const)
        if (group !== undefined) group.visible = shown;
    },
  };
}
