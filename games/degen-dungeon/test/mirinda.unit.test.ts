import {
  Box3,
  InstancedMesh,
  Matrix4,
  type Object3D,
  Quaternion,
  Vector3,
} from "three";
import { describe, expect, it } from "vitest";

import { dashArch, dashDesk } from "../src/rules/course.ts";
import { spotNamed } from "../src/rules/places.ts";
import type { DayState } from "../src/rules/types.ts";
import { metres } from "../src/view/city.ts";
import { ticketDesk } from "../src/view/dash-gates.ts";
import { fanOfTickets } from "../src/view/dash-ticket.ts";
import { dancingAt, hostAt, hostTalking } from "../src/view/hostess.ts";
import { personOf } from "../src/view/people/body/people.ts";
import { tallAt, undercrown } from "../src/view/people/hair/hawk.ts";
import { scalpOf } from "../src/view/people/hair/roots.ts";
import { personIds } from "../src/view/people/town.ts";
import { feather } from "../src/view/plumes.ts";
import { speakerOf } from "../src/view/speaker.ts";
import { talkMoment } from "../src/view/talk-shots.ts";
import { buildZuri } from "../src/view/zuri.ts";
import { started } from "./support/replay.ts";

const day = started(3, 4, 2);
const atArch: DayState = { ...day, ...dashArch };
const named = (root: Object3D, name: string): Object3D => {
  const found = root.getObjectByName(name);
  if (found === undefined) throw new Error(`no ${name}`);
  return found;
};
const placeOf = (thing: Object3D): Vector3 =>
  thing.getWorldPosition(new Vector3());

describe("Miss Mirinda", () => {
  it("is modelled as herself, in gold and satin, and is never one of the crowd", () => {
    const parts = personOf("mirinda").parts.map(({ name }) => name);
    expect(parts).toEqual(
      expect.arrayContaining([
        "face",
        "bare",
        "top",
        "bottom",
        "metal",
        "shine",
      ]),
    );
    expect(personIds.map(String)).not.toContain("mirinda");
  });

  it("wears her hair in a ridge from brow to nape, tallest over the crown, and clear of her diadem", () => {
    const scalp = scalpOf(personOf("mirinda"));
    const middle = scalp.roots.filter(
      ({ at }) => Math.abs(at.x) < scalp.unit * 0.4,
    );
    const by = (side: 1 | -1) =>
      middle.reduce((far, root) =>
        root.at.z * side > far.at.z * side ? root : far,
      );
    const crown = middle.reduce((top, root) =>
      root.at.y > top.at.y ? root : top,
    );
    expect(tallAt(crown, scalp)).toBeGreaterThan(tallAt(by(-1), scalp) * 1.2);
    expect(tallAt(crown, scalp)).toBeGreaterThan(tallAt(by(1), scalp));
    const free = undercrown(scalp).roots;
    expect(free.length).toBeLessThan(scalp.roots.length);
    expect(free.length).toBeGreaterThan(scalp.roots.length / 2);

    const zuri = buildZuri();
    zuri.pose(0, 1, { talking: false });
    const [locks] = named(zuri.root, "afro-hawk").children;
    if (!(locks instanceof InstancedMesh)) throw new Error("no coils");
    const box = new Box3();
    const matrix = new Matrix4();
    for (let k = 0; k < locks.count; k += 1) {
      locks.getMatrixAt(k, matrix);
      box.expandByPoint(new Vector3().setFromMatrixPosition(matrix));
    }
    const size = box.getSize(new Vector3());
    expect(size.x).toBeLessThan(size.z / 1.5);
    expect(box.max.y).toBeGreaterThan(0.15);
  });

  it("holds her tickets up to whoever is near, and lets them hang as she walks", () => {
    const zuri = buildZuri();
    const guest = new Vector3(0.4, 1.5, 2);
    for (let k = 1; k <= 60; k += 1)
      zuri.pose(0, k / 30, { guest, talking: true });
    const tickets = named(zuri.root, "gold-tickets");
    const shown = placeOf(tickets);
    expect(shown.y).toBeGreaterThan(1.05);
    expect(shown.z).toBeGreaterThan(0.15);
    // The cards stand up out of her hand.
    const up = new Vector3(0, 1, 0).applyQuaternion(
      tickets.getWorldQuaternion(new Quaternion()),
    );
    expect(up.y).toBeGreaterThan(0.7);
    for (let k = 61; k <= 150; k += 1)
      zuri.pose(7, k / 30, { guest, talking: false });
    zuri.root.updateMatrixWorld(true);
    expect(placeOf(tickets).y).toBeLessThan(shown.y - 0.1);
    const dancer = buildZuri({ tickets: false });
    dancer.pose(0, 1, { moving: "danceEasy", talking: false });
    expect(dancer.root.getObjectByName("gold-tickets")).toBeUndefined();
  });

  it("wears feathers at her ears and in her crown that trail as she moves and hang straight again", () => {
    const zuri = buildZuri();
    const guest = new Vector3(0, 1.5, 3);
    let clock = 0;
    const live = (frames: number, turning = 0): void => {
      for (let k = 0; k < frames; k += 1) {
        clock += 1 / 30;
        zuri.root.rotation.y += turning;
        zuri.pose(0, clock, { guest, talking: false });
      }
    };
    live(150);
    const earrings: Object3D[] = [];
    zuri.root.traverse((one) => {
      if (one.name === "feather-earring") earrings.push(one);
    });
    expect(earrings).toHaveLength(2);
    const plume = named(zuri.root, "crown-plume");
    // How far a thing leans from the way it rests: straight up in the world.
    const lean = (thing: Object3D): number =>
      new Vector3(0, 1, 0)
        .applyQuaternion(thing.getWorldQuaternion(new Quaternion()))
        .angleTo(new Vector3(0, 1, 0));
    const [ear = plume] = earrings;
    expect(lean(ear)).toBeLessThan(0.45);
    expect(lean(plume)).toBeLessThan(0.6);
    const before = lean(ear);
    live(6, 0.35);
    expect(Math.abs(lean(ear) - before)).toBeGreaterThan(0.05);
    live(200);
    expect(lean(ear)).toBeCloseTo(before, 1);
    // Set down across the city, they are at rest there at once.
    zuri.root.position.set(200, 0, 90);
    live(1);
    expect(lean(ear)).toBeLessThan(0.45);
    const shape = feather({
      barbs: 20,
      curl: 0.3,
      long: 0.2,
      seed: 1,
      wide: 0.03,
    });
    shape.computeBoundingBox();
    const size = shape.boundingBox?.getSize(new Vector3());
    expect(size?.y).toBeGreaterThan(0.18);
    expect(size?.x).toBeGreaterThan(0.025);
    expect(size?.x).toBeLessThan(0.07);
  });

  it("fans four tickets out, each printed on both sides, and has a desk to sell them from", () => {
    const fan = fanOfTickets();
    expect(fan.children.map(({ children }) => children.length)).toEqual([
      2, 2, 2, 2,
    ]);
    const leans = fan.children.map(({ rotation }) => rotation.z);
    expect(leans).toEqual([...leans].sort((a, b) => b - a));
    const size = new Box3().setFromObject(ticketDesk("QUIZ"));
    expect(size.max.y).toBeGreaterThan(2.5);
    expect(size.max.x - size.min.x).toBeLessThan(2.4);
  });

  it("is who the hero talks to about the Dash and on the dance floor, and the camera looks at her", () => {
    const arch = speakerOf({ ...atArch, talk: "zuri" });
    expect(arch?.id).toBe("mirinda");
    expect(
      Math.hypot(
        (arch?.x ?? 0) - metres(dashArch.x),
        (arch?.z ?? 0) - metres(dashArch.z),
      ),
    ).toBeLessThan(3);
    // Behind her desk while a run is on, come up to a hero in the street, and at The Long Game.
    const quiz = hostTalking({ ...day, ...dashDesk, dash: 8, talk: "quiz-0" });
    expect(quiz?.x).toBeGreaterThan(metres(dashDesk.x) + 1);
    const street = { x: 18_000, z: 16_200 };
    expect(hostAt({ ...day, zuri: street })).toEqual({ x: 181.2, z: 162.5 });
    const floor = spotNamed("partner");
    expect(
      hostTalking({
        ...day,
        talk: "partner-0",
        x: floor?.x ?? 0,
        z: floor?.z ?? 0,
      }),
    ).toEqual(dancingAt);
    // Out of time across the city, it is only words; and another talk is somebody else's.
    expect(hostTalking({ ...day, talk: "dash-out", x: 40_000 })).toBeNull();
    expect(hostTalking({ ...atArch, talk: "wallet" })).toBeNull();
    expect(hostTalking(atArch)).toBeNull();
    expect(hostAt({ ...started(3, 4, 1), ...dashArch })).toBeNull();
    // She stands taller than most: the camera looks higher.
    const hero = { heading: 0, x: 0, y: 0, z: 0 };
    const other = { id: "a", x: 2, y: 0, z: 0 };
    const [low, high] = [other, { ...other, high: 0.18 }].map(
      (who) => talkMoment("close", hero, 1.7, who, 0).face[1],
    );
    expect((high ?? 0) - (low ?? 0)).toBeCloseTo(0.18);
  });
});
