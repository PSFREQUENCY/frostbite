import { Group, Matrix4, type Object3D } from "three";

import { many, sharedKit, single, type Placed } from "./kit/kit.ts";
import { lap, onRing, pylons } from "./track.ts";

// The Green Line Express: an elevated track round the eight outer boroughs, through every stop, on white pylons, and a train that runs it
// all day (`kit/`). The train is only for looks; the rules move a rider from stop to stop.
export interface Line {
  readonly root: Group;
  run(seconds: number): void;
}
const deck = 22;
const facing = ([x, z, turn]: readonly [number, number, number]): Matrix4 =>
  new Matrix4().makeRotationY(Math.PI / 2 - turn).setPosition(x, 0, z);

export function buildLine(): Line {
  const root = new Group();
  root.name = "green-line";
  const posts = many(
    "pylon",
    pylons.map((at): Placed => [facing(at), "#ffffff"]),
    false,
    900,
  );
  posts.name = "line-posts";
  const length = 10;
  root.add(
    posts,
    many(
      "track",
      Array.from({ length: lap / length }, (_, k): Placed => [
        facing(onRing((k + 0.5) * length)),
        "#ffffff",
      ]),
      false,
      900,
    ),
  );
  const cars: Object3D[] = Array.from({ length: 4 }, () => {
    const car = single("railcar", sharedKit().solid);
    car.name = "train";
    root.add(car);
    return car;
  });
  return {
    root,
    run(seconds) {
      cars.forEach((car, index) => {
        const [x, z, turn] = onRing(seconds * 14 - index * 9.4);
        car.position.set(x, deck + 0.45, z);
        car.rotation.y = Math.PI / 2 - turn;
      });
    },
  };
}
