import {
  Color,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PointLight,
} from "three";

import { venues } from "../rules/venues.ts";
import { many, one, type Placed } from "./kit/kit.ts";
import { neonOf } from "./signs/inks.ts";
import { createLetters } from "./signs/letters.ts";
import { buildPark } from "./ground/grass.ts";
import { hall, radius, toon } from "./hall.ts";
import { cornerOf } from "./lots.ts";
import { towerOf } from "./tower-designs.ts";
import { murals } from "./prints.ts";
import { createProps, type Handle } from "./props.ts";
import { buildSkateGround } from "./skate-ground.ts";
import { furnish, openAir, tint } from "./venue-kits.ts";
import { buildDex } from "./dex.ts";
import { podium } from "./podium.ts";
import { crowns } from "./venue-lots.ts";
import { buildMovie, type Movie } from "./movie.ts";
import { matte, softBox } from "./kit/matte.ts";

// The landmarks of Nakasato, every one open to walk into (`venues.ts` in the rules says where): round halls with a doorway and an arched
// canopy to the street, a dome or a neon-rimmed roof, the name over the door, and inside a library's curved shelves, a bank's teller and
// vault, a museum's plinths, an NFT gallery's glowing frames, a VR dome's pods, a giant arcade, three clubs with dance floors, a cinema,
// a record label's booth under its tower, and a creator studio; the skate park and the green are open to the sky. Lookout posts stand in
// the parks, picture vending machines glow by every door, and the tallest towers wear company names. The floors and screens pulse, and
// one lamp lights the hall the hero is nearest.
export interface Venues {
  readonly root: Group;
  show(seconds: number, night: number, x?: number, z?: number): void;
}

const lookouts: readonly (readonly [number, number, number, number])[] = [
  [2, 0, 21, 21],
  [2, 2, 30, 12],
];
export function buildVenues(): Venues {
  const root = new Group();
  root.name = "venues";
  const props = createProps("venue-props");
  const letters = createLetters();
  const lights: Handle[] = [];
  const machines: [number, number, number][] = [];
  const movies: { movie: Movie; x: number; z: number }[] = [];
  for (const venue of venues) {
    const group = new Group();
    group.name = `venue-${venue.kind}`;
    const [cx, cz] = [venue.middle.x / 100, venue.middle.z / 100];
    const out = venue.out;
    // `a` across and `b` toward the doorway; for a doorway to the north, both turn round. The Global DEX stands on its podium.
    const lift = venue.kind === "bank" ? podium : 0;
    const place = (a: number, b: number, y: number) =>
      [cx + a * out, y + lift, cz + b * out] as const;
    if (!openAir(venue)) hall(venue, group, letters);
    if (venue.kind === "bank") {
      group.children.forEach((part) => (part.position.y += lift));
      root.add(buildDex());
    }
    lights.push(...furnish(venue.kind, place, props).lights);
    // The cinema's screen plays its films (`movie.ts`), facing the seats and the doorway.
    if (venue.kind === "cinema") {
      const movie = buildMovie(23.4, 8.6);
      movie.mesh.position.set(...place(0, -15.3, 5));
      movie.mesh.rotation.y = out === 1 ? 0 : Math.PI;
      group.add(movie.mesh);
      movies.push({ movie, x: cx, z: cz });
    }
    if (venue.kind === "park")
      root.add(
        buildPark({
          pond: [0, 0, 11],
          round: true,
          size: 40,
          trees: 11,
          x: cx,
          z: cz,
        }),
      );
    if (venue.kind === "skate") root.add(buildSkateGround());
    if (openAir(venue)) {
      const art = murals();
      const mural = new Mesh(
        softBox(24, 3, 0.4),
        art === null ? toon("#3a3f47") : matte({ map: art }),
      );
      mural.name = "mural-wall";
      // (The skate park's is along its west side, out of the way of the camera.)
      if (venue.kind === "skate") {
        mural.position.set(cx - 21.4, 1.5, cz + 4);
        mural.rotation.y = Math.PI / 2;
      } else mural.position.set(cx, 1.5, cz - out * 19.5);
      group.add(mural);
    }
    root.add(group);
    if (!openAir(venue) && venue.kind !== "bank")
      for (const side of [-6, 6])
        machines.push([cx + side, cz + out * 20.2, out === 1 ? 0 : Math.PI]);
  }
  root.add(props.build());
  for (const [borough, corner, u, w] of lookouts) {
    const [x0, z0] = cornerOf(borough, corner);
    const tower = one("lookout");
    tower.position.set(x0 + u, 0, z0 + w);
    root.add(tower);
  }
  // The machines that sell pictures nobody asked for, by every door.
  root.add(
    many(
      "vending",
      machines.map(([x, z, turn], index): Placed => [
        new Matrix4().makeRotationY(turn).setPosition(x, 0, z),
        neonOf[index % neonOf.length] ?? "#ff4fa3",
      ]),
      false,
      90,
    ),
  );
  // A company's name standing on the roof of the tallest tower in most boroughs, on a white plinth; they rise with the towers.
  const tops = new Group();
  tops.name = "crowns";
  const names = createLetters();
  for (const [borough, name] of Object.entries(crowns)) {
    const tower = [0, 3]
      .map((corner) => towerOf(Number(borough), corner))
      .find((found) => found !== null);
    if (tower === undefined || tower === null) continue;
    const crown = new Mesh(
      softBox(12, 1.2, 1.2),
      new MeshBasicMaterial({ color: "#fff1b8" }),
    );
    crown.name = "crown";
    crown.position.set(tower.x, tower.height + 0.6, tower.z);
    tops.add(crown);
    for (const back of [0, Math.PI])
      names.add(
        name,
        [tower.x, tower.height + 2.9, tower.z + Math.cos(back) * 0.3],
        back,
        3,
        16,
        "#ffd166",
      );
  }
  tops.add(names.build("tower-names", 900));
  root.add(tops, letters.build("venue-names", 900));
  const lamp = new PointLight("#ffe2b0", 0, 30, 1.2);
  lamp.name = "venue-lamp";
  root.add(lamp);
  const colour = new Color();
  return {
    root,
    show(seconds, night, x = -999, z = -999) {
      // The floors and screens pulse, brighter at night.
      lights.forEach((handle, index) => {
        colour.set(tint(index + Math.floor(seconds * 2)));
        props.paint(handle, colour.multiplyScalar(0.6 + night * 0.4));
      });
      const near = venues.find(
        ({ middle }) =>
          Math.hypot(middle.x / 100 - x, middle.z / 100 - z) < radius + 6,
      );
      lamp.intensity = near === undefined || openAir(near) ? 0 : 14;
      for (const { movie, x: mx, z: mz } of movies)
        if (Math.hypot(mx - x, mz - z) < 90) movie.play(seconds);
      if (near !== undefined)
        lamp.position.set(near.middle.x / 100, 6, near.middle.z / 100);
    },
  };
}
