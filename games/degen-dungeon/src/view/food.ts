import { Group, Matrix4, Mesh, PlaneGeometry } from "three";

import { nightTick } from "../rules/constants.ts";
import { dogOut, foodSites } from "../rules/food.ts";
import { rooms } from "../rules/rooms.ts";
import type { DayState } from "../rules/types.ts";
import { buildLooked, type Actor } from "./actor.ts";
import { painted } from "./signs/neon-board.ts";
import { metres } from "./city.ts";
import { gangLook } from "./looks.ts";
import { frameOf, front } from "./shop-frame.ts";
import { many, one, type Placed } from "./kit/kit.ts";
import { stringLights } from "./string-lights.ts";

// The food places (`rules/food.ts`): Silky's spinning sign on a pole at every gas station's forecourt (it turns all day and glows neon
// after nightfall), three Crypto Shacks (a hut with a drive-through window, a menu board and a spinning neon coin), the Floe Food Court's
// four stalls and tables under string lights, Biscuit the dog (waiting by the noodle stall, then trotting at the hero's heels until she
// is home), the streaming pod's ring light in The Dome VR, and the Diamond Hands gang at the hero's side once they walk up. It reads the
// day and decides nothing.
export interface Food {
  readonly root: Group;
  show(day: DayState | null, seconds: number): void;
}

export function buildFood(): Food {
  const root = new Group();
  root.name = "food";
  // Silky's signs: a rounded cabinet on a tall post, its face lit both sides, and the coin over each shack, turning.
  const silkyFace = painted("SILKY", "#ff4fd8", 2.4);
  const spinners: Group[] = [];
  for (const room of rooms.filter(({ kind }) => kind === "gas")) {
    const { toX, toZ } = frameOf(room);
    const pole = one("polesign", "#ff4fd8");
    pole.position.set(toX(11.6), 0, toZ(front + 6.8));
    for (const side of [1, -1]) {
      const face = new Mesh(new PlaneGeometry(2.85, 1.12), silkyFace);
      face.position.set(0, 6.6, side * 0.178);
      face.rotation.y = side === 1 ? 0 : Math.PI;
      pole.add(face);
    }
    spinners.push(pole);
    root.add(pole);
  }
  // The Crypto Shacks: a boarded hut north of the spot with its window onto the street, a menu board, and a great coin on a post.
  const menu = painted("MENU", "#5beac6", 0.84);
  for (const site of foodSites.filter(({ id }) => id.startsWith("shack-"))) {
    const hut = one("shack");
    hut.position.set(metres(site.x), 0, metres(site.z) - 3.2);
    const board = new Mesh(new PlaneGeometry(0.92, 1.1), menu);
    board.position.set(-1.3, 0.64, 1.555);
    const coin = one("coinsign");
    coin.position.set(2.6, 5.4, 0);
    hut.add(board, coin);
    spinners.push(coin);
    root.add(hut);
  }
  // The Floe Food Court: four stalls in a row behind the spot, with tables under parasols in front, and a string of bulbs over them.
  const court = foodSites.find(({ id }) => id === "food-court");
  const [cx, cz] = [metres(court?.x ?? 0), metres(court?.z ?? 0)];
  root.add(
    many(
      "stall",
      ["#ff6fb5", "#e8b42e", "#2fbf9a", "#4a8fe8"].map((colour, k): Placed => [
        new Matrix4().makeTranslation(cx - 6.6 + k * 4.4, 0, cz - 4),
        colour,
      ]),
      false,
      120,
    ),
    many(
      "parasol",
      Array.from({ length: 6 }, (_, k): Placed => [
        new Matrix4()
          .makeRotationY(k)
          .setPosition(
            cx - 5 + (k % 3) * 5,
            0,
            cz + 1 + Math.floor(k / 3) * 3.5,
          ),
        k % 2 === 0 ? "#e8452f" : "#2f8fb0",
      ]),
      false,
      120,
    ),
    stringLights(cx - 8.5, cx + 8.5, 4.2, cz - 1),
  );
  // Biscuit: a small tan dog, modelled, her tail on its own.
  const dog = one("dog");
  dog.name = "biscuit";
  const tail = one("dogtail");
  tail.position.set(0, 0.42, -0.29);
  dog.add(tail);
  root.add(dog);
  const kennel = foodSites.find(({ id }) => id === "dog");
  // The streaming pod: a ring light on a stand.
  const pod = foodSites.find(({ id }) => id === "vr-stream");
  const ring = one("ringlight");
  ring.position.set(metres(pod?.x ?? 0), 0, metres(pod?.z ?? 0) - 1);
  root.add(ring);
  // The gang: two of them, a step either side of the hero.
  const gang: Actor[] = [0, 1].map((index) => {
    const member = buildLooked(gangLook, `gang-${String(index)}`);
    root.add(member.root);
    return member;
  });
  let last = 0;
  return {
    root,
    show(day, seconds) {
      const dt = Math.min(0.1, Math.max(0, seconds - last));
      last = seconds;
      root.visible = day !== null;
      if (day === null) return;
      const night = day.tick >= nightTick;
      silkyFace.emissiveIntensity = night ? 1.25 : 0.6;
      for (const spinner of spinners) spinner.rotation.y = seconds * 1.4;
      // Biscuit waits by the noodle stall, then follows the hero home to the shack.
      const found =
        day.done.includes("dog-found") && !day.done.includes("dog-returned");
      dog.visible = dogOut(day) || found;
      if (found) dog.position.set(metres(day.x) - 0.9, 0, metres(day.z) + 0.9);
      else dog.position.set(metres(kennel?.x ?? 0), 0, metres(kennel?.z ?? 0));
      tail.rotation.z = Math.sin(seconds * 14) * 0.6;
      ring.visible =
        day.streamFrom >= 0 ||
        Math.hypot(
          metres(day.x) - ring.position.x,
          metres(day.z) - ring.position.z,
        ) < 40;
      gang.forEach((member, index) => {
        member.root.visible = day.gang !== null;
        if (day.gang === null) return;
        member.root.position.set(
          metres(day.gang.x) + (index === 0 ? -1.3 : 1.3),
          0,
          metres(day.gang.z) - 0.8,
        );
        member.root.lookAt(metres(day.x), 0, metres(day.z));
        member.move(0, seconds + index, dt, day.talk === "gang");
      });
    },
  };
}
