import { recordingRuns } from "@frostbite/test-kit/simulated-game-host";
import { afterEach, describe, expect, it } from "vitest";

import { byId, closeGame, play, settle } from "./support/page.ts";

afterEach(closeGame);

describe("Degen Dungeon 1, bundled and run against a simulated platform", () => {
  it("connects, and lets the player start only once it has", async () => {
    const { window } = await play();
    await settle();
    // The simulated page has no WebGL, so the game says it is drawing the island flat, and plays on.
    expect(byId(window, "status")?.textContent).toBe(
      "Connected. No 3D here, so the island is drawn flat.",
    );
    expect(byId(window, "start")?.hasAttribute("disabled")).toBe(false);
    // Before a run only the act button is on, as the way to play; the rest wait for a day.
    expect(byId(window, "act")?.hasAttribute("disabled")).toBe(false);
    expect(byId(window, "jump")?.hasAttribute("disabled")).toBe(true);
    byId(window, "act")?.dispatchEvent(new window.MouseEvent("click"));
    await settle(100);
    expect(byId(window, "pause")?.hasAttribute("disabled")).toBe(false);
  });

  it("keeps a game's hero: a later day wakes them at once, and the ring comes back only once the story is won", async () => {
    const recorded = recordingRuns();
    const { window } = await play(
      { best: 0, day: 2, hero: 0, seen: true },
      {},
      { runs: recorded.runs },
    );
    await settle();
    byId(window, "start")?.dispatchEvent(new window.MouseEvent("click"));
    await settle(100);
    expect(byId(window, "pick")?.hasAttribute("hidden")).toBe(true);
    expect(window.document.body.dataset.awake).toBe("yes");
    closeGame();
    const after = await play({
      best: 0,
      day: 5,
      hero: 0,
      seen: true,
      won: true,
    });
    await settle();
    byId(after.window, "start")?.dispatchEvent(
      new after.window.MouseEvent("click"),
    );
    await settle(100);
    expect(byId(after.window, "pick")?.hasAttribute("hidden")).toBe(false);
    expect(after.window.document.body.dataset.awake).toBe("no");
  }, 40_000);

  it("carries on from the best the platform hands back", async () => {
    const { window } = await play({ best: 41, day: 2, hero: 0 });
    await settle();
    expect(byId(window, "best")?.textContent).toBe("41");
  });

  it("starts a day, says what the hero wakes up to and nothing about the platform, and sends the day once it ends", async () => {
    const recorded = recordingRuns();
    const { stored, window } = await play(
      { best: 0 },
      {},
      { runs: recorded.runs },
    );
    await settle();
    byId(window, "start")?.dispatchEvent(new window.MouseEvent("click"));
    await settle(100);
    // The run waits on the hero's card; acting wakes the hero.
    expect(byId(window, "pick")?.hasAttribute("hidden")).toBe(false);
    expect(byId(window, "pick-start")?.textContent).toBe(
      "ENTER TO WAKE UP - DAY 1 OF 7",
    );
    byId(window, "act")?.dispatchEvent(new window.MouseEvent("click"));
    await settle(100);
    expect(byId(window, "pick")?.hasAttribute("hidden")).toBe(true);
    expect(byId(window, "note")?.textContent).toBe(
      "You wake with a crown on your head and an arrow in your shoulder, and remember asking for neither.",
    );
    expect(byId(window, "act")?.hasAttribute("disabled")).toBe(false);
    // Sid wakes at his own door: the act there opens home, and the first answer is sleep, which ends the day.
    byId(window, "act")?.dispatchEvent(new window.MouseEvent("click"));
    await settle(50);
    expect(byId(window, "talk")?.hasAttribute("hidden")).toBe(false);
    byId(window, "act")?.dispatchEvent(new window.MouseEvent("click"));
    await settle(100);
    // Lights out plays first; a tap passes over it.
    expect(byId(window, "clip-title")?.textContent).toBe("LIGHTS OUT");
    byId(window, "clip")?.dispatchEvent(new window.MouseEvent("click"));
    await settle(100);
    const start = byId(window, "start");
    expect(start?.textContent).toBe("Another day");
    expect(start?.hasAttribute("hidden")).toBe(false);
    expect(byId(window, "note")?.textContent).not.toMatch(
      /platform|claim|seed/i,
    );
    expect(recorded.submitted).toHaveLength(1);
    expect(recorded.submitted[0]?.runId).toBe("run-1");
    expect(recorded.submitted[0]?.record).toMatchObject({
      claims: [],
      config: { day: 1, hero: 10 },
      seed: 424_242,
    });
    // A night at home moves the story on to day two.
    expect(stored.progress).toMatchObject({
      best: 0,
      day: 2,
      hero: 10,
      seen: true,
      slip: false,
    });
  }, 40_000);

  it("sends nothing for a run that was never started", async () => {
    const recorded = recordingRuns();
    const { window } = await play({ best: 0 }, {}, { runs: recorded.runs });
    await settle();
    byId(window, "act")?.dispatchEvent(new window.MouseEvent("click"));
    await settle(100);
    expect(recorded.submitted).toHaveLength(0);
  });

  it("says so when the platform does not answer, and can still be played", async () => {
    const { window } = await play(undefined, {
      loadProgress: async () => {
        throw new Error("down");
      },
    });
    await settle();
    expect(window.document.getElementById("status")?.textContent).toBe(
      "The platform said: unavailable",
    );
    expect(
      window.document.getElementById("start")?.hasAttribute("disabled"),
    ).toBe(false);
  });
});
