import { Vector3 } from "three";
import { describe, expect, it } from "vitest";

import { figureFor } from "../src/view/crowd-looks.ts";
import {
  creatures,
  folk,
  isPerson,
  kindOfWho,
  personOfWho,
  share,
} from "../src/view/folk.ts";
import { personOf } from "../src/view/people/body/people.ts";
import { styles } from "../src/view/people/hair/cuts.ts";
import { locksOf } from "../src/view/people/hair/flowing.ts";
import { scalpOf } from "../src/view/people/hair/roots.ts";
import { personIds, type PersonId } from "../src/view/people/town.ts";

const sum = (ids: readonly (keyof typeof share)[]): number =>
  ids.reduce((all, id) => all + share[id], 0);

describe("who lives in Nakasato", () => {
  it("is the city its owner asked for, in every hundred", () => {
    expect(sum(folk)).toBe(100);
    expect(sum(["ama", "dayo", "kojo", "rosa"])).toBe(63);
    for (const pair of [
      ["lucia", "mateo"],
      ["priya", "arjun"],
      ["freya", "conor"],
      ["mei", "kenji"],
    ] as const) {
      expect(sum(pair)).toBe(6);
      expect(share[pair[0]]).toBe(share[pair[1]]);
    }
    expect([
      share.alien,
      sum(["bear", "cat", "fox"]),
      share.troll,
      sum(["snowman", "unicorn"]),
      share.robot,
    ]).toEqual([3, 3, 3, 3, 1]);
    for (const from of [0, 57]) {
      const seen = new Map<string, number>();
      for (let who = from; who < from + 100; who += 1) {
        const id = folk[kindOfWho(who)] ?? "";
        seen.set(id, (seen.get(id) ?? 0) + 1);
      }
      for (const id of folk) expect(seen.get(id), id).toBe(share[id]);
    }
    // Whoever has something to say is always a person.
    const said = new Set<PersonId>();
    for (let who = 0; who < 400; who += 1) said.add(personOfWho(who));
    expect(said.size).toBe(personIds.length);
  });

  it("makes a figure of each: people with hair of their own, creatures with a head and hide of theirs", () => {
    for (const id of folk) {
      const { figure, packed } = figureFor(id, 0.09, 0.05);
      figure.computeBoundingBox();
      const tall = figure.boundingBox?.max.y ?? 0;
      expect(tall, id).toBeGreaterThan(1.3);
      expect(tall, id).toBeLessThan(2.7);
      expect(packed).toBe(personOf(isPerson(id) ? id : creatures[id].like));
      const bone = figure.getAttribute("bone");
      const much = figure.getAttribute("much");
      expect(bone.count).toBe(much.count);
    }
  });

  it("grows falling hair clear of the skull, short hair short and long hair past the chin", () => {
    for (const id of ["priya", "mei", "kenji", "arjun"] as const) {
      const scalp = scalpOf(personOf(id));
      const locks = locksOf(scalp, styles[id], 80);
      expect(locks.length).toBeGreaterThan(40);
      const lowest = Math.min(...locks.flat().map(({ y }) => y));
      const drop = (scalp.centre.y - lowest) / scalp.unit;
      if (styles[id].long > 4) expect(drop, id).toBeGreaterThan(3);
      else expect(drop, id).toBeLessThan(4.6);
      // None of it runs through the middle of the head.
      const middle = new Vector3();
      for (const at of locks.flat())
        expect(middle.copy(at).sub(scalp.centre).length(), id).toBeGreaterThan(
          scalp.unit,
        );
    }
  });
});
