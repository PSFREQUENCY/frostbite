import {
  CapsuleGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import {
  aroundCourt,
  court,
  frontAngle,
  frontOf,
} from "../../world/town-map.ts";
import { clay, glow, ownClay } from "../clay.ts";
import { pick } from "../../world/pick.ts";

// The Hover Park on the Waterfront's east side: a smooth concrete bowl with a glowing lip, a ramp and a rail beside it, and three riders
// on hoverboards carving round the bowl, rising up its walls and dropping back in.

// When a game of H.O.V.E.R. was last on screen (seconds): the park's own riders clear the bowl for it.
export const bowlSession = { at: -9 };

export function createHoverPark(): {
  readonly group: Group;
  update(time: number): void;
} {
  const group = new Group();
  const [x, z] = aroundCourt(
    2,
    frontAngle(frontOf("park", 2)),
    court.face + 11,
  );
  group.position.set(x, 0, z);
  // The bowl: a lathed dish standing on the ground, its walls curving up to a lip and down outside.
  const profile = [
    ...[0, 1, 2, 3, 4, 5, 6].map(
      (step) => new Vector2(0.01 + step, 0.05 + (step / 6) ** 2 * 1.9),
    ),
    new Vector2(6.5, 1.75),
    new Vector2(6.8, 0),
  ];
  const concrete = ownClay("#9a9aa8", { prints: 0.1 });
  concrete.side = DoubleSide;
  const bowl = new Mesh(new LatheGeometry(profile, 48), concrete);
  bowl.receiveShadow = true;
  const lip = new Mesh(new TorusGeometry(6, 0.12, 8, 64), glow("#7ff0e0", 1.6));
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 1.97;
  const ramp = new Mesh(
    new RoundedBoxGeometry(3, 1.4, 4, 3, 0.3),
    clay("#7a7a88", { prints: 0.1 }),
  );
  ramp.position.set(8.4, 0.4, -2);
  ramp.rotation.x = -0.32;
  const rail = new Mesh(
    new CapsuleGeometry(0.07, 5, 4, 8),
    glow("#ff7ab0", 1.4),
  );
  rail.rotation.x = Math.PI / 2;
  rail.position.set(8.4, 0.9, 3.4);
  group.add(bowl, lip, ramp, rail);
  const riders = [0, 1, 2].map((at) => {
    const rider = new Group();
    const board = new Mesh(
      new CapsuleGeometry(0.22, 0.8, 4, 10),
      glow(pick(["#7ff0e0", "#f2c74a", "#ff7ab0"], at), 1.2),
    );
    board.rotation.x = Math.PI / 2;
    board.scale.z = 0.25;
    const body = new Mesh(
      new CapsuleGeometry(0.2, 0.7, 4, 10),
      clay(pick(["#c8622a", "#2a6a8a", "#8a2a6a"], at)),
    );
    body.position.y = 0.75;
    const head = new Mesh(new SphereGeometry(0.17, 12, 10), clay("#7a4a30"));
    head.position.y = 1.35;
    rider.add(board, body, head);
    group.add(rider);
    return rider;
  });
  return {
    group,
    update(time) {
      riders.forEach((rider, at) => {
        rider.visible = time - bowlSession.at > 0.5;
        const turn = time * (0.9 + at * 0.25) + at * 2.1;
        const radius = 3.2 + Math.sin(time * 1.3 + at) * 2;
        rider.position.set(
          Math.cos(turn) * radius,
          0.2 + (radius / 6) ** 2 * 1.9,
          Math.sin(turn) * radius,
        );
        rider.rotation.y = -turn;
        rider.rotation.z = -0.2 - (radius / 6) * 0.5;
      });
    },
  };
}
