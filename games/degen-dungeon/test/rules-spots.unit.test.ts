import { spotNamed } from "../src/rules/places.ts";
import { describe, expect, it } from "vitest";

import { faucetDun } from "../src/rules/constants.ts";
import { talkOf } from "../src/page/words.ts";
import { createBot } from "./support/bot.ts";
import { refusal } from "./support/replay.ts";

const at = (id: string): readonly [number, number] => {
  const spot = spotNamed(id);
  return [spot?.x ?? 0, spot?.z ?? 0];
};
const now = (bot: ReturnType<typeof createBot>) => ({ tick: bot.here().tick });

describe("spots", () => {
  it("give first DUN once, carry one parcel at a time and pay on delivery, more to a charmer", () => {
    const bot = createBot(1, 7, 1);
    bot.go(18_000, 18_000);
    expect(refusal(bot.here(), "act", now(bot))).toBe("nothing to do here");
    bot.use("faucet");
    expect([bot.state().pocket, bot.state().talk]).toEqual([
      faucetDun,
      "paper",
    ]);
    expect(refusal(bot.state(), "act", now(bot))).toBe("answer first");
    bot.pick(3);
    expect(refusal(bot.state(), "act", now(bot))).toBe(
      "that is used up for today",
    );
    const floor = spotNamed("drop-exchange");
    bot.go(floor?.x ?? 0, floor?.z ?? 0);
    expect(refusal(bot.here(), "act", now(bot))).toBe(
      "nothing to deliver here",
    );
  });

  it("refuse a second parcel, a delivery to the wrong door, and a home that is not yours", () => {
    const bot = createBot(1, 0, 1);
    bot.use("gig-neon");
    expect(bot.state().parcel).toBe("drop-exchange");
    const desk = spotNamed("gig-exchange");
    bot.go(desk?.x ?? 0, desk?.z ?? 0);
    expect(refusal(bot.here(), "act", now(bot))).toBe(
      "deliver the parcel you carry first",
    );
    const shaft = spotNamed("drop-shaft");
    bot.go(shaft?.x ?? 0, shaft?.z ?? 0);
    expect(refusal(bot.here(), "act", now(bot))).toBe(
      "nothing to deliver here",
    );
    bot.use("drop-exchange");
    expect([
      bot.state().gigs,
      bot.state().pocket,
      bot.state().made,
      bot.state().rep,
    ]).toEqual([1, 198, 198, 10]);
    // Rally's bed, in Rally's loft.
    const rally = spotNamed("home-7");
    bot.go(rally?.x ?? 0, rally?.z ?? 0);
    expect(refusal(bot.here(), "act", now(bot))).toBe("this is not your place");
  });

  it("sell loot for half, stash the pocket in the freezer, and refuse when there is nothing to sell or stash", () => {
    const bot = createBot(1, 4, 4);
    bot.go(...at("fence"));
    expect(refusal(bot.here(), "act", now(bot))).toBe("nothing to sell");
    bot.go(...at("freezer"));
    expect(refusal(bot.here(), "act", now(bot))).toBe("nothing to stash");
    bot.use("loot-vault");
    expect([bot.state().hot, bot.state().heat, bot.state().rep]).toEqual([
      600,
      160 - 36,
      0,
    ]);
    bot.use("fence");
    expect([bot.state().hot, bot.state().pocket, bot.state().fenced]).toEqual([
      0, 300, 300,
    ]);
    bot.go(...at("freezer"));
    const carried = bot.here().pocket;
    bot.act();
    expect([bot.state().pocket, bot.state().freezer]).toEqual([
      0,
      4_000 + carried,
    ]);
    expect(bot.state().done).toContain("stash");
  });

  it("hold a tool, a word, and a booth that sells a new look to those with heat and DUN", () => {
    const bot = createBot(1, 7, 5);
    bot.go(...at("rebrand"));
    expect(refusal(bot.here(), "act", now(bot))).toBe("no heat to lose");
    bot.use("word-b");
    bot.use("loot-vault");
    bot.use("rebrand");
    expect([bot.state().words, bot.state().heat, bot.state().pocket]).toEqual([
      1,
      0,
      3_000 - 150,
    ]);
    const broke = createBot(1, 7, 1);
    broke.use("loot-stall");
    broke.go(...at("rebrand"));
    expect(refusal(broke.here(), "act", now(broke))).toBe("not enough DUN");
    const tooled = createBot(1, 8, 1);
    tooled.use("tool-magnet");
    expect(tooled.state().tools).toBe(1);
  });
});

describe("offers", () => {
  it("wait for an answer; a scam taken costs the pocket, and walked away from it is a scam spotted", () => {
    const bot = createBot(1, 1, 5);
    bot.use("offer-kiki");
    expect(bot.state().talk).toBe("offer-kiki");
    expect(refusal(bot.state(), "act", now(bot))).toBe("answer first");
    bot.pick(true);
    expect([
      bot.state().pocket,
      bot.state().rugged,
      bot.state().talk,
      bot.state().drain,
    ]).toEqual([3_000 - 400, 1, null, 4]);
    expect(refusal(bot.state(), "act", now(bot))).toBe(
      "that is used up for today",
    );
    const wary = createBot(1, 1, 1);
    wary.use("offer-kiki");
    wary.pick(false);
    expect([wary.state().spotted, wary.state().pocket]).toEqual([1, 0]);
    const poor = createBot(1, 1, 1);
    poor.use("offer-kiki");
    poor.pick(true);
    expect([poor.state().pocket, poor.state().rugged]).toEqual([0, 1]);
  });

  it("pay when they are honest, and the seed decides the one that could be either", () => {
    const bot = createBot(1, 4, 1);
    bot.use("offer-scruff");
    bot.pick(true);
    expect([bot.state().pocket, bot.state().made]).toEqual([400, 400]);
    const honest = createBot(1, 7, 5);
    honest.use("offer-yield");
    honest.pick(true);
    expect(honest.state().pocket).toBe(3_300);
    const scam = createBot(3, 7, 5);
    scam.use("offer-yield");
    scam.pick(true);
    expect(scam.state().pocket).toBe(2_700);
    const passed = createBot(1, 7, 5);
    passed.use("offer-yield");
    passed.pick(false);
    expect([passed.state().spotted, passed.state().pocket]).toEqual([0, 3_000]);
  });

  it("recruits a crew of three at most, never the lead; a no can be asked again, and a full crew sends its first mate home", () => {
    const bot = createBot(1, 0, 1);
    bot.go(...at("recruit-0"));
    expect(refusal(bot.here(), "act", now(bot))).toBe("that is you");
    bot.use("recruit-7");
    bot.pick(false);
    expect(bot.state().crew).toEqual([]);
    bot.act();
    bot.pick(true);
    bot.use("recruit-2");
    bot.pick(true);
    expect(bot.state().crew).toEqual([7, 2]);
    bot.use("recruit-4");
    expect(talkOf(bot.state())?.say).toContain("Rally would head home");
    bot.pick(true);
    expect(bot.state().crew).toEqual([2, 4]);
    expect(refusal(bot.state(), "act", now(bot))).toBe(
      "that is used up for today",
    );
  });
});
