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

afterEach(closeGame);

// WW3's page, bundled and run against a simulated platform: it connects, says plainly when it cannot draw the arena in 3D, and still
// plays: the title, the select screen, the Fate Gate, a Road's first week with its $DUN receipt and the high street's stores.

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

describe("WW3, bundled and run against a simulated platform", () => {
  it("connects, says it cannot draw in 3D here, and opens on the title with the milestone tray", async () => {
    const { window } = await play();
    await settle(200);
    expect(byId(window, "status")?.textContent).toBe("Connected.");
    expect(byId(window, "start")?.hasAttribute("disabled")).toBe(false);
    expect(byId(window, "note")?.textContent).toMatch(/3D/);
    expect(byId(window, "ui")?.textContent).toContain("Road to Genesis Mania");
    expect(byId(window, "badges")?.textContent).toContain("/35");
  });

  it("walks from the title to the Fate Gate, lets fate choose, and starts the Road with a signing bonus", async () => {
    const recorded = recordingRuns();
    const { window } = await play({ best: 0 }, {}, { runs: recorded.runs });
    installFakeAudio(window);
    await settle(200);
    expect(click(window, "Road to Genesis Mania")).toBe(true);
    await settle(150);
    expect(byId(window, "ui")?.textContent).toContain("Freddy Frost");
    expect(click(window, "Let fate choose")).toBe(true);
    await settle(150);
    expect(byId(window, "ui")?.textContent).toContain("The Fate Gate");
    expect(click(window, /^🐋$/)).toBe(true);
    await settle(400);
    expect(byId(window, "ui")?.textContent).toMatch(/Fate chose/);
    window.dispatchEvent(
      new window.KeyboardEvent("keydown", { code: "Enter" }),
    );
    await settle(300);
    expect(byId(window, "ui")?.textContent).toContain("Week 1 of 5");
    expect(byId(window, "money")?.textContent).toBe("$DUN 500");
    expect(byId(window, "receipt")?.textContent).toContain("Signing bonus");
    expect(click(window, "Walk the high street")).toBe(true);
    await settle(150);
    expect(byId(window, "ui")?.textContent).toContain("The High Street");
    expect(click(window, "GM Café")).toBe(true);
    await settle(150);
    expect(click(window, /Gas Latte/)).toBe(true);
    await settle(200);
    expect(byId(window, "money")?.textContent).toBe("$DUN 440");
    expect(byId(window, "receipt")?.textContent).toContain("Gas Latte");
    expect(byId(window, "ui")?.textContent).toContain("Done this week");
  });

  it("keeps the world feed going beside the arena", async () => {
    const { window } = await play();
    await settle(3_500);
    expect(
      byId(window, "world")?.querySelectorAll("li").length,
    ).toBeGreaterThan(0);
  });
});
