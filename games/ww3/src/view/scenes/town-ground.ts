import {
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  RingGeometry,
} from "three";

import {
  avenueHalf,
  court,
  courts,
  plaza,
  townEdge,
} from "../../world/town-map.ts";
import { pick } from "../../world/pick.ts";
import { clay, glow, ownClay } from "../clay.ts";

// The ground the town stands on: the land round it, each district's own ground (fields, sand and sea, lawns, the Undercity's black
// paving with its glowing grid), the plaza in the middle with the ring road round it and its glowing lanes, the six avenues out, and
// each court's paving with a ring of light in its district's colour. The water and the lanes shimmer.

export const districtHues = [
  "#c9b6ff",
  "#ff7ab0",
  "#7ff0e0",
  "#9fe870",
  "#f2c74a",
  "#3fb4e8",
] as const;
// Each court's paving: Downtown's pale stone, the Strip's dark lacquer, the Waterfront's boardwalk, the Parkland's lawn, the Farmland's
// packed earth and the Undercity's black.
const courtFloors = [
  "#6a6478",
  "#3a2448",
  "#8a6a4a",
  "#3f7a3a",
  "#7a5f3a",
  "#1c1c28",
] as const;
const districtGround = [
  "#2e2a36",
  "#2a1f30",
  "#c8b27a",
  "#2f5a30",
  "#4a5a2a",
  "#16161e",
] as const;

// A part flat on the ground, facing up.
export const flat = <T extends Mesh>(part: T, y: number): T => {
  part.rotation.x = -Math.PI / 2;
  part.position.y = y;
  part.receiveShadow = true;
  return part;
};

export function createGround(): { group: Group; update(time: number): void } {
  const group = new Group();
  const disk = (
    radius: number,
    colour: string,
    x: number,
    z: number,
    y: number,
  ): Mesh => {
    const made = flat(
      new Mesh(new CircleGeometry(radius, 48), clay(colour, { prints: 0.06 })),
      y,
    );
    made.position.x = x;
    made.position.z = z;
    return made;
  };
  group.add(disk(townEdge + 30, "#1f2a24", 0, 0, -0.02));
  courts.forEach((one, at) => {
    group.add(disk(26, pick(districtGround, at), one.x, one.z, 0));
    group.add(
      disk(court.walk + 0.4, pick(courtFloors, at), one.x, one.z, 0.02),
    );
    const inlay = flat(
      new Mesh(new RingGeometry(5.6, 5.8, 64), glow(pick(districtHues, at), 1)),
      0.04,
    );
    inlay.position.set(one.x, 0.04, one.z);
    group.add(inlay);
  });
  group.add(disk(plaza.edge, "#4a4650", 0, 0, 0.02));
  group.add(disk(16, "#5a5468", 0, 0, 0.025));
  group.add(
    flat(
      new Mesh(
        new RingGeometry(plaza.ring - 2.6, plaza.ring + 2.6, 120),
        clay("#2a2830", { prints: 0.04 }),
      ),
      0.03,
    ),
  );
  const lanes: Mesh[] = [];
  for (const radius of [plaza.ring - 2.4, plaza.ring + 2.4]) {
    const lane = flat(
      new Mesh(
        new RingGeometry(radius - 0.06, radius + 0.06, 120),
        glow("#7ff0e0", 0.9),
      ),
      0.04,
    );
    lanes.push(lane);
    group.add(lane);
  }
  for (const one of courts) {
    const length = court.far - court.walk + 1 - plaza.ring;
    const middle = plaza.ring + length / 2;
    const avenue = flat(
      new Mesh(
        new PlaneGeometry(avenueHalf * 2, length),
        clay("#2a2830", { prints: 0.04 }),
      ),
      0.035,
    );
    avenue.rotation.z = Math.PI / 2 - one.angle;
    avenue.position.set(
      Math.cos(one.angle) * middle,
      0.035,
      Math.sin(one.angle) * middle,
    );
    const line = flat(
      new Mesh(new PlaneGeometry(0.12, length), glow("#f2c74a", 0.7)),
      0.045,
    );
    line.rotation.z = avenue.rotation.z;
    line.position.set(avenue.position.x, 0.045, avenue.position.z);
    group.add(avenue, line);
  }
  // The Waterfront's sea, south and east of its court, with a boardwalk along its edge.
  const waterfront = pick(courts, 2);
  const sea = new Mesh(
    new CylinderGeometry(26, 26, 0.1, 64),
    ownClay("#1f5a8a", { prints: 0.02 }),
  );
  sea.position.set(waterfront.x + 30, -0.01, waterfront.z + 30);
  group.add(sea);
  // The Undercity's paving: a grid of thin glowing lines.
  const undercity = pick(courts, 5);
  const grid = new InstancedMesh(
    new BoxGeometry(46, 0.02, 0.08),
    glow("#3fb4e8", 0.8),
    16,
  );
  const place = new Matrix4();
  const turn = new Matrix4();
  for (let line = 0; line < 8; line += 1) {
    const offset = -21 + line * 6;
    place.makeTranslation(undercity.x, 0.015, undercity.z + offset);
    grid.setMatrixAt(line, place);
    turn.makeRotationY(Math.PI / 2);
    place
      .makeTranslation(undercity.x + offset, 0.015, undercity.z)
      .multiply(turn);
    grid.setMatrixAt(line + 8, place);
  }
  group.add(grid);
  return {
    group,
    update(time) {
      sea.position.y = -0.01 + Math.sin(time * 0.8) * 0.02;
      lanes.forEach((lane, at) => {
        lane.visible = Math.sin(time * 2 + at) > -0.95;
      });
    },
  };
}
