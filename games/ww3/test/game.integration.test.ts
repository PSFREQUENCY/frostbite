import { installFakeAudio } from "@frostbite/game-sdk/audio/fake";
import { recordingRuns } from "@frostbite/test-kit/simulated-game-host";
import { afterEach, describe, expect, it } from "vitest";

import {
  byId,
  closeGame,
  play,
  settle,
  type GameWindow,
} from "./support/page.ts";
import { openingWords } from "../src/ui/town-words.ts";

afterEach(closeGame);

// WW3's page, bundled and run against a simulated platform: it connects, says plainly when it cannot draw the arena in 3D, and still
// plays: the opening, the Fate Gate, a Road's first week with its $DUN receipt, and a walk into a store to order at its counter.

const click = (window: GameWindow, label: string | RegExp): boolean => {
  const found = [...window.document.querySelectorAll("button")].find(
    (button) =>
      typeof label === "string"
        ? button.textContent === label
        : label.test(button.textContent ?? ""),
  );
  found?.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
  return found !== undefined;
};

// Holds `codes` down until `done` is true (polling every 40 ms, for at most `ms`), then lets them go.
async function holdUntil(
  window: GameWindow,
  codes: readonly string[],
  done: () => boolean,
  ms = 6_000,
): Promise<boolean> {
  for (const code of codes)
    window.dispatchEvent(new window.KeyboardEvent("keydown", { code }));
  for (let waited = 0; waited < ms && !done(); waited += 40) await settle(40);
  for (const code of codes)
    window.dispatchEvent(new window.KeyboardEvent("keyup", { code }));
  return done();
}

const useLabel = (window: GameWindow): string =>
  window.document.querySelector(".explore .use")?.textContent ?? "";

describe("WW3, bundled and run against a simulated platform", () => {
  it("connects, says it cannot draw in 3D here, and opens on the flight to the Fate Gate with the milestone tray", async () => {
    const { window } = await play();
    await settle(200);
    expect(byId(window, "status")?.textContent).toBe("Connected.");
    expect(byId(window, "start")?.hasAttribute("disabled")).toBe(false);
    expect(byId(window, "note")?.textContent).toMatch(/3D/);
    expect(byId(window, "ui")?.textContent).toContain(openingWords.street);
    expect(byId(window, "badges")?.textContent).toContain("/36");
  });

  it("skips to the Fate Gate, lets fate choose, starts the Road with a signing bonus, and walks into a store to order", async () => {
    const recorded = recordingRuns();
    const { window } = await play({ best: 0 }, {}, { runs: recorded.runs });
    installFakeAudio(window);
    await settle(200);
    const enter = (): boolean =>
      window.dispatchEvent(
        new window.KeyboardEvent("keydown", { code: "Enter" }),
      );
    enter();
    await settle(150);
    expect(byId(window, "ui")?.textContent).toContain("The Fate Gate");
    expect(click(window, /^🐋$/)).toBe(true);
    await settle(400);
    expect(byId(window, "ui")?.textContent).toMatch(/Fate chose/);
    enter();
    await settle(300);
    expect(byId(window, "ui")?.textContent).toContain("Week 1 of 5");
    expect(byId(window, "money")?.textContent).toBe("$DUN 500");
    expect(byId(window, "receipt")?.textContent).toContain("Signing bonus");
    expect(useLabel(window)).toBe("Go home");
    expect(
      await holdUntil(window, ["ArrowRight"], () =>
        useLabel(window).includes("GM Café"),
      ),
    ).toBe(true);
    enter();
    await settle(150);
    await holdUntil(window, ["ArrowUp"], () => false, 1_800);
    expect(
      await holdUntil(window, ["ArrowRight"], () =>
        useLabel(window).includes("counter"),
      ),
    ).toBe(true);
    enter();
    await settle(150);
    expect(click(window, /Gas Latte/)).toBe(true);
    await settle(200);
    expect(byId(window, "money")?.textContent).toBe("$DUN 440");
    expect(byId(window, "receipt")?.textContent).toContain("Gas Latte");
  });

  it("keeps the world feed going beside the arena", async () => {
    const { window } = await play();
    await settle(3_500);
    expect(
      byId(window, "world")?.querySelectorAll("li").length,
    ).toBeGreaterThan(0);
  });
});
