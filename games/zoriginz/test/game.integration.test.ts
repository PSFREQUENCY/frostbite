import { defaultSound } from "@frostbite/game-sdk/audio/settings";
import { recordingRuns } from "@frostbite/test-kit/simulated-game-host";
import { afterEach, describe, expect, it } from "vitest";

import {
  byId,
  closeGame,
  play,
  settle,
  type GameWindow,
} from "./support/page.ts";

afterEach(closeGame);

const click = (window: GameWindow, id: string): void =>
  void byId(window, id)?.dispatchEvent(new window.MouseEvent("click"));
const disabled = (window: GameWindow, id: string): boolean | undefined =>
  byId(window, id)?.hasAttribute("disabled");

describe("ZoriginZ, bundled and run against a simulated platform", () => {
  it("connects, and lets the player begin only once it has, with the wheel and the tunnel waiting for a chronicle", async () => {
    const { window } = await play();
    await settle();
    expect(byId(window, "status")?.textContent).toBe("Connected.");
    expect(disabled(window, "start")).toBe(false);
    for (const id of [
      "season",
      "year-turn",
      "decade",
      "dig",
      "history",
      "seal",
      "intent",
    ])
      expect(disabled(window, id), id).toBe(true);
  });

  it("carries on from the best the platform hands back", async () => {
    const { window } = await play({ best: 41 });
    await settle();
    expect(byId(window, "best")?.textContent).toBe("41");
  });

  it("begins a chronicle, turns the wheel, reads a typed intent, digs, and sends the chronicle once it is sealed", async () => {
    const recorded = recordingRuns();
    const { stored, window } = await play(
      { best: 0 },
      {},
      { runs: recorded.runs },
    );
    await settle();
    click(window, "start");
    await settle(150);
    expect(byId(window, "note")?.textContent).toMatch(/intent|soul/u);
    expect(byId(window, "note")?.textContent).not.toMatch(
      /platform|claim|seed/iu,
    );
    expect(byId(window, "start")?.hasAttribute("hidden")).toBe(true);
    expect(byId(window, "say")?.textContent).toContain("walks into");
    click(window, "season");
    await settle(80);
    expect(byId(window, "era")?.hasAttribute("hidden")).toBe(false);
    const intent = byId(window, "intent");
    if (!(intent instanceof window.HTMLInputElement))
      throw new Error("no intent line");
    intent.value = "guard the village";
    intent.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter" }));
    await settle(80);
    expect(intent.value).toBe("");
    click(window, "dig");
    await settle(80);
    expect(byId(window, "say")?.textContent).toMatch(/well hole/u);
    click(window, "history");
    await settle(60);
    expect(byId(window, "tapestry")?.hasAttribute("hidden")).toBe(false);
    click(window, "tapestry-close");
    click(window, "seal");
    await settle(60);
    expect(recorded.submitted).toHaveLength(0);
    click(window, "seal");
    await settle(300);
    expect(recorded.submitted).toHaveLength(1);
    expect(recorded.submitted[0]?.record).toMatchObject({
      inputs: [
        { type: "wait" },
        { type: "act" },
        { type: "dig" },
        { type: "end" },
      ],
    });
    expect(byId(window, "start")?.textContent).toBe("Begin anew");
    expect(byId(window, "start")?.hasAttribute("hidden")).toBe(false);
    expect(
      [...(byId(window, "earned")?.children ?? [])].length,
    ).toBeGreaterThanOrEqual(3);
    expect(stored.progress).toEqual({
      best: expect.any(Number),
      sound: defaultSound,
    });
  }, 40_000);

  it("sends nothing for a chronicle that was never begun", async () => {
    const recorded = recordingRuns();
    const { window } = await play({ best: 0 }, {}, { runs: recorded.runs });
    await settle();
    click(window, "seal");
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
    expect(byId(window, "status")?.textContent).toBe(
      "The platform said: unavailable",
    );
    expect(disabled(window, "start")).toBe(false);
    click(window, "start");
    await settle(150);
    expect(disabled(window, "season")).toBe(false);
  });
});
