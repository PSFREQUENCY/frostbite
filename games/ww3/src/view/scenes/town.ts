import { Group, Mesh, OctahedronGeometry, TorusGeometry } from "three";

import { homes, type Home } from "../../rules/fighter-types.ts";
import {
  aroundCourt,
  court,
  courts,
  doorAt,
  frontAngle,
  frontOf,
  fronts,
  plaza,
} from "../../world/town-map.ts";
import { glow, ownClay } from "../clay.ts";
import { pick } from "../../world/pick.ts";
import { createFolk, type Path } from "../folk.ts";
import type { Tape } from "../vhs.ts";
import { createSpire, faceIn, neonSign } from "./architecture.ts";
import { doorLamps, gateFront, shuttlePad, storeFront } from "./fronts.ts";
import { createBillboards } from "./billboards.ts";
import { createMountain, type Mountain } from "./mountain.ts";
import { studioFront } from "./dance-studio.ts";
import { createHoverPark } from "./hover-park.ts";
import { createPark, createTrees, townTrees } from "./nature.ts";
import { createSparring } from "./sparring.ts";
import {
  exchangeTower,
  foundryLofts,
  hypeStoop,
  stripMotel,
  undercityStairs,
  vaultBunker,
} from "./pads-city.ts";
import type { Pad } from "./pads-kit.ts";
import {
  badlandsRanch,
  fallsFarm,
  socialBench,
  swampShack,
  wildsCabin,
} from "./pads-land.ts";
import { harborHouseboat, isleHut } from "./pads-water.ts";
import { createGround, districtHues } from "./town-ground.ts";
import { createTraffic } from "./traffic.ts";

// The town at night, one big place to explore: the plaza and its spire wound with light in the middle, the ring road round it with
// traffic going over, and six avenues out to six districts, each a court of curved, glowing fronts with its own ground and its own
// start pads: Downtown (the Exchange Tower's penthouse, the café, the Drip Shop, Block Realty, the Contract Lab), the Strip (the motel,
// the Hype stoop, the arcade, the Tape Rental, the glass-fronted Dance Studio), the Waterfront (a houseboat, a beach hut, the Genesis
// Shuttle, the Hover Park's bowl), the Parkland (Hodl Park, the Sparring Grounds' three practice rings, the Social's bench, the cabin
// in the Wilds), the Farmland (the farm by the falls, the ranch, the swamp shack) and
// the Undercity (the stairs down, the Foundry's lofts, the vault bunker, the ZK Dojo, the POW Gym). Trees, lamps and townsfolk
// everywhere; a gold beacon over the doors that move the week on and a gold ring on the player's own start pad.

export interface Town {
  readonly group: Group;
  // Which hometown is the player's (the rules' home number): its pad gets the gold ring, and the fronts take its colours.
  set(home: number): void;
  // Which fronts (by number in `fronts`) carry a beacon.
  light(lit: readonly number[]): void;
  // Where the player is, so the spire never stands between them and the camera.
  near(x: number, z: number): void;
  // The penthouse elevator's cab, `rise` of the way up the spire.
  lift(rise: number): void;
  // The WAGMI mountain over the town, where the climbs happen.
  readonly mountain: Mountain;
  // The main event's posters, once the fight is made (the player and the top contender), or none.
  fight(pair: readonly [number, number] | null): void;
  update(time: number): void;
}

const pads: Readonly<Record<Home, () => Pad>> = {
  badlands: badlandsRanch,
  exchange: exchangeTower,
  falls: fallsFarm,
  foundry: foundryLofts,
  genesis: vaultBunker,
  harbor: harborHouseboat,
  hype: hypeStoop,
  isles: isleHut,
  social: socialBench,
  strip: stripMotel,
  swamp: swampShack,
  undercity: undercityStairs,
  wilds: wildsCabin,
};
const tints = [
  "#3a1f5a",
  "#5a2a1f",
  "#1f3a5a",
  "#2a4a2a",
  "#4a1f3a",
  "#1f4a4a",
  "#5a4a1f",
] as const;

// The townsfolk's walks: round the plaza's pavements, out and back along the avenues, and across each court.
const walks: readonly Path[] = [
  ...Array.from({ length: 16 }, (_, at): Path => {
    const radius = at % 2 === 0 ? 18 : plaza.edge - 0.8;
    const angle = at * 0.83;
    return {
      from: [Math.cos(angle) * radius, Math.sin(angle) * radius],
      pause: at % 4 === 0 ? 4 : 1.2,
      speed: 0.7 + (at % 5) * 0.16,
      to: [Math.cos(angle + 0.5) * radius, Math.sin(angle + 0.5) * radius],
    };
  }),
  ...courts.flatMap((one, at): Path[] => [
    {
      from: [Math.cos(one.angle) * 30, Math.sin(one.angle) * 30],
      pause: 2,
      speed: 0.9 + at * 0.05,
      to: aroundCourt(at, one.angle + Math.PI, court.walk - 2),
    },
    {
      from: aroundCourt(at, one.angle - 0.9, 8),
      pause: 3,
      speed: 0.8,
      to: aroundCourt(at, one.angle + 2.2, 8),
    },
    {
      from: aroundCourt(at, -1.2, 9.5),
      pause: 5,
      speed: 0.7,
      to: aroundCourt(at, -2, 9.5),
    },
  ]),
];

export function createTown(tapes: readonly Tape[]): Town {
  const group = new Group();
  group.name = "town";
  const ground = createGround();
  const spire = createSpire();
  const folk = createFolk(walks, 5);
  const trees = createTrees(townTrees(), 2);
  const traffic = createTraffic();
  const mountain = createMountain();
  const billboards = createBillboards();
  group.add(
    mountain.group,
    billboards.group,
    ground.group,
    spire.group,
    folk.mesh,
    trees.group,
    traffic.group,
  );
  const moving: { update(time: number): void }[] = [
    ground,
    spire,
    trees,
    traffic,
  ];
  const neons: Mesh[] = [];
  const beacons: Mesh[] = [];
  const paints = fronts.map((_, at) =>
    ownClay(pick(tints, at % tints.length), { prints: 0.06 }),
  );
  fronts.forEach((front, at) => {
    const angle = frontAngle(at);
    const [bx, bz] = doorAt(at);
    const beacon = new Mesh(new OctahedronGeometry(0.32), glow("#f2c74a", 3));
    beacon.position.set(bx, 3.4, bz);
    beacon.visible = false;
    group.add(beacon);
    beacons.push(beacon);
    if (front.kind === "home") {
      const pad = pads[pick(homes, front.which)]();
      const [px, pz] = aroundCourt(front.court, angle, court.face);
      pad.group.position.set(px, 0, pz);
      faceIn(pad.group, angle);
      group.add(pad.group);
      moving.push(pad);
      return;
    }
    const sign = neonSign(
      front.sign,
      at % 2 === 0 ? "#ff7ab0" : "#7ff0e0",
      4.2,
    );
    const [sx, sz] = aroundCourt(front.court, angle, court.face - 0.1);
    sign.position.set(sx, front.kind === "park" ? 2.6 : 3.75, sz);
    faceIn(sign, angle);
    neons.push(sign);
    group.add(sign);
    if (front.kind === "park" && front.which === 1) group.add(createSparring());
    else if (front.kind === "park") {
      const park = front.which === 2 ? createHoverPark() : createPark(at);
      group.add(park.group);
      moving.push(park);
    } else if (front.kind === "gym" && front.which === 3) {
      const studio = studioFront(at, pick(paints, at));
      group.add(studio.group, doorLamps(at));
      moving.push(studio);
    } else if (front.kind === "trail" || front.kind === "metro") {
      const down = front.kind === "metro";
      group.add(gateFront(at, down ? "#3fb4e8" : "#f2c74a", down));
    } else if (front.kind === "shuttle") {
      const pad = shuttlePad(at);
      group.add(pad.group);
      moving.push(pad);
    } else {
      group.add(storeFront(at, pick(paints, at), tapes), doorLamps(at));
    }
  });
  // Each district's name, high over the way in from the plaza, facing the camera.
  courts.forEach((one, at) => {
    const name = neonSign(one.name, pick(districtHues, at), 6);
    name.position.set(
      Math.cos(one.angle) * (court.far - court.walk),
      6.2,
      Math.sin(one.angle) * (court.far - court.walk),
    );
    group.add(name);
  });
  // The gold ring on the player's own start pad.
  const mine = new Mesh(
    new TorusGeometry(1.3, 0.09, 8, 40),
    glow("#f2c74a", 2.4),
  );
  mine.rotation.x = -Math.PI / 2;
  mine.position.y = 0.12;
  group.add(mine);
  return {
    group,
    light(lit) {
      beacons.forEach((beacon, at) => {
        beacon.visible = lit.includes(at);
      });
    },
    fight: billboards.show,
    lift: spire.lift,
    mountain,
    near(x, z) {
      spire.group.visible = !(Math.abs(x) < 6 && z < 0 && z > -15);
    },
    update(time) {
      folk.update(time);
      for (const part of moving) part.update(time);
      beacons.forEach((beacon, at) => {
        beacon.position.y = 3.4 + Math.sin(time * 3 + at) * 0.18;
        beacon.rotation.y = time * 2;
      });
      mine.scale.setScalar(1 + Math.sin(time * 3) * 0.08);
      // A sign now and then stutters, the way old neon does.
      neons.forEach((sign, at) => {
        sign.visible =
          Math.sin(time * 13 + at * 7) > -0.97 ||
          Math.floor(time * 3 + at) % 5 !== 0;
      });
    },
    set(home) {
      const [x, z] = doorAt(frontOf("home", home));
      mine.position.x = x;
      mine.position.z = z;
      paints.forEach((paint, at) =>
        paint.color.set(pick(tints, (home + at) % tints.length)),
      );
    },
  };
}
