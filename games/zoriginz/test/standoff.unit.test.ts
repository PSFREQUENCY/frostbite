import { describe, expect, it } from "vitest";

import { here } from "../src/rules/settlements.ts";
import { peacePrice } from "../src/rules/standoff.ts";
import {
  caveInWeeks,
  shelterOf,
  stretches,
  tunnelLength,
} from "../src/rules/tunnel.ts";
import type { World } from "../src/rules/types.ts";
import { away, begin, deed, go, reasonOf, shaped } from "./support/worlds.ts";

const lio = 4;
// Wynbrook with Lio the smith gone over to the bandits, holding a grudge and a chest of the village's coin, and the wheel turned a season
// so that Lio is waiting at the gate.
function facing(change: (copy: World) => void = () => undefined): World {
  const set = shaped(begin(), (copy) => {
    const one = copy.known[0]?.people[lio];
    if (one === undefined) throw new Error("no Lio");
    Object.assign(one, { chest: 60, grudge: 80, leader: true, role: "bandit" });
    one.lastStandoff = -1_000;
    change(copy);
  });
  return go(set, "wait", { span: "season" });
}
const lioOf = (world: World) => here(world)?.people[lio];

describe("a standoff at the gate", () => {
  it("stops the wheel, and nothing else can be done until it is answered", () => {
    const world = facing();
    expect(world.standoff).toBe(lio);
    expect(world.week).toBe(13);
    expect(reasonOf(world, "wait", { span: "year" })).toBe(
      "a standoff must be answered first",
    );
    expect(reasonOf(world, "act", deed("offer", 0))).toBe(
      "a standoff must be answered first",
    );
    expect(reasonOf(world, "act", deed("steal", lio))).toBe(
      "a standoff must be answered first: talk, offer, bribe, threaten, protect, or walk away",
    );
    expect(reasonOf(world, "dig")).toBe("a standoff must be answered first");
    expect(reasonOf(world, "climb", { dir: 1 })).toBe(
      "a standoff must be answered first",
    );
    // Talking leaves it standing.
    expect(go(world, "act", deed("observe", lio)).standoff).toBe(lio);
  });

  it("ends in peace for an heirloom of the leader's own blood, or for coin enough to ease the grudge", () => {
    const heirloom = facing((copy) =>
      copy.wanderer.heirlooms.push({ from: lio, id: 7 }),
    );
    const blood = go(heirloom, "act", deed("offer", lio));
    expect(blood.standoff).toBe(-1);
    expect(blood.wanderer.heirlooms).toEqual([]);
    expect(lioOf(blood)).toMatchObject({
      grudge: 0,
      leader: false,
      role: "smith",
    });
    expect(blood.counters.mended).toBe(1);
    expect(reasonOf(facing(), "act", deed("offer", lio))).toBe(
      "you have too little coin to make peace",
    );
    const rich = facing((copy) => void (copy.wanderer.coin = 500));
    const leader = lioOf(rich);
    if (leader === undefined) throw new Error("no Lio");
    const paid = go(rich, "act", deed("offer", lio));
    expect(paid.wanderer.coin).toBe(500 - peacePrice(leader));
    expect(lioOf(paid)?.grudge).toBe(40);
    expect(paid.ledger.some((entry) => entry.kind === "paid-off")).toBe(true);
    const eased = go(
      facing((copy) => {
        copy.wanderer.coin = 500;
        const one = copy.known[0]?.people[lio];
        if (one !== undefined) one.grudge = 60;
      }),
      "act",
      deed("offer", lio),
    );
    expect(lioOf(eased)?.leader).toBe(false);
  });

  it("pays the blades off with a bribe, which the Age of Oaths refuses", () => {
    expect(
      reasonOf(
        facing((copy) => void (copy.wanderer.coin = 5)),
        "act",
        deed("bribe", lio),
      ),
    ).toBe("you have too little coin to pay the blades");
    const purse = facing((copy) => void (copy.wanderer.coin = 100));
    const price = Math.trunc((lioOf(purse)?.chest ?? 0) / 2) + 10;
    const bought = go(purse, "act", deed("bribe", lio));
    expect(bought).toMatchObject({ standoff: -1 });
    expect(bought.wanderer.coin).toBe(100 - price);
    expect(lioOf(bought)?.chest).toBe(0);
    const sworn = go(
      facing((copy) => {
        copy.directives[0] = 1;
        copy.wanderer.coin = 100;
      }),
      "act",
      deed("bribe", lio),
    );
    expect(sworn.standoff).toBe(lio);
    expect(sworn.wanderer.coin).toBeLessThan(100);
  });

  it("is fought: with the village's guards a strong wanderer drives the leader out, alone a weak one is robbed", () => {
    const strong = go(
      facing((copy) => void (copy.wanderer.endurance = 100)),
      "act",
      deed("protect", lio),
    );
    expect(strong.standoff).toBe(-1);
    expect(lioOf(strong)?.exiled).toBe(true);
    expect(strong.ledger.some((entry) => entry.kind === "drove-out")).toBe(
      true,
    );
    const weak = go(
      facing((copy) => {
        copy.wanderer.endurance = 0;
        const one = copy.known[0]?.people[lio];
        if (one !== undefined) one.chest = 200;
      }),
      "act",
      deed("threaten", lio),
    );
    expect(weak.ledger.some((entry) => entry.kind === "robbed")).toBe(true);
    expect(weak.wanderer.coin).toBe(27);
  });

  it("is fled by walking away, at the cost of some food", () => {
    const fled = go(facing(), "travel", { dir: 4 });
    expect(fled.standoff).toBe(-1);
    expect(fled.ledger.some((entry) => entry.kind === "fled")).toBe(true);
  });
});

describe("the village tunnel", () => {
  it("is dug a stretch at a time, for a season and ten coin, from the well hole to the long way out", () => {
    let world = shaped(begin(), (copy) => void (copy.wanderer.coin = 200));
    for (const name of stretches) {
      const before = world.week;
      world = go(world, "dig");
      expect(world.ledger.at(-1)).toMatchObject({ kind: "dug", what: name });
      expect(world.week - before).toBe(13);
    }
    expect(here(world)?.tunnel).toBe(tunnelLength);
    expect(world.wanderer.coin).toBe(120);
    expect(world.counters).toMatchObject({ dug: 8, reopened: 0, tunnelled: 8 });
    expect(reasonOf(world, "dig")).toBe(
      "the tunnel is finished, from the well to the fields",
    );
  });

  it("cannot be dug without coin, in turmoil, away from a village, or while something else must be answered", () => {
    const broke = shaped(begin(), (copy) => void (copy.wanderer.coin = 9));
    expect(reasonOf(broke, "dig")).toBe(
      "a stretch of tunnel needs ten coin for its timber",
    );
    const stirred = shaped(begin(), (copy) => {
      const place = copy.known[0];
      if (place !== undefined) place.unrest = 80;
    });
    expect(reasonOf(stirred, "dig")).toBe(
      "the village is in too much turmoil to dig",
    );
    expect(reasonOf(away(begin()), "dig")).toBe(
      "there is no village here to dig under",
    );
    const speaking = shaped(begin(), (copy) => {
      copy.communion = { answers: [], archon: 0, asked: [-1, -1, -1] };
    });
    expect(reasonOf(speaking, "dig")).toBe("the Archon is speaking: answer it");
    const high = shaped(
      begin(),
      (copy) => void (copy.climb = { band: 2, peak: 0 }),
    );
    expect(reasonOf(high, "dig")).toBe("there is no digging on the mountain");
  });

  it("is reopened by a later generation, and caves in a stretch after ten years of nobody digging", () => {
    const old = shaped(begin(), (copy) => {
      copy.wanderer.generation = 2;
      const place = copy.known[0];
      if (place !== undefined) Object.assign(place, { tunnel: 3, tunnelBy: 1 });
    });
    expect(go(old, "dig").counters.reopened).toBe(1);
    const left = shaped(begin(), (copy) => {
      const place = copy.known[0];
      if (place !== undefined)
        Object.assign(place, { tunnel: 3, tunnelWeek: -caveInWeeks });
    });
    expect(here(go(left, "wait", { span: "season" }))?.tunnel).toBe(2);
  });

  it("hides more of the village the deeper it runs, and from the watch bell on turns a raid away", () => {
    expect([0, 1, 2, 4, 5, 6, 7, 8].map((level) => shelterOf(level))).toEqual([
      { coin: 4, food: 5, scatter: 10, turned: false, unrest: 4 },
      { coin: 4, food: 5, scatter: 10, turned: false, unrest: 2 },
      { coin: 4, food: 10, scatter: 10, turned: false, unrest: 2 },
      { coin: 8, food: 10, scatter: 10, turned: false, unrest: 2 },
      { coin: 8, food: 10, scatter: 15, turned: false, unrest: 2 },
      { coin: 8, food: 10, scatter: 15, turned: false, unrest: 2 },
      { coin: 0, food: 0, scatter: 25, turned: true, unrest: 0 },
      { coin: 0, food: 0, scatter: 25, turned: true, unrest: 0 },
    ]);
  });
});
