import { installFakeAudio } from "@frostbite/game-sdk/audio/fake";
import { afterEach, describe, expect, it } from "vitest";

import { byId, closeGame, play, settle } from "./support/page.ts";

afterEach(closeGame);

// The keys, the pause and the sound of the page, played here through the real page.
describe("the page's keys, pause and sound", () => {
  const driver = async () => {
    const { stored, window } = await play({ best: 0 });
    const audio = installFakeAudio(window);
    await settle(200);
    const press = (code: string) =>
      window.dispatchEvent(new window.KeyboardEvent("keydown", { code }));
    return { audio, press, stored, window };
  };

  it("skips the opening on Enter, leaves the gate on Escape, opens the select screen on Enter and walks it with the arrows", async () => {
    const { press, window } = await driver();
    press("Enter");
    await settle(100);
    press("Escape");
    await settle(100);
    press("Enter");
    await settle(100);
    const name = () => window.document.querySelector(".detail h3")?.textContent;
    const first = name();
    press("ArrowRight");
    await settle(100);
    expect(name()).not.toBe(first);
    press("ArrowDown");
    await settle(100);
    expect(window.document.querySelector(".tab.on")).not.toBeNull();
  });

  it("pauses on P and from its button, and says so", async () => {
    const { press, window } = await driver();
    press("KeyP");
    await settle(50);
    expect(byId(window, "note")?.textContent).not.toBe("");
    byId(window, "pause")?.dispatchEvent(new window.MouseEvent("click"));
    await settle(50);
    expect(byId(window, "pause")?.textContent).toMatch(/pause/i);
  });

  it("clicks its picks with a sound", async () => {
    const { audio, press, window } = await driver();
    window.dispatchEvent(new window.PointerEvent("pointerdown"));
    press("Enter");
    await settle(50);
    const before = audio.oscillators.length;
    const own = [...window.document.querySelectorAll("button")].find(
      (button) => button.textContent === "Choose your own wrestler",
    );
    own?.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    await settle(100);
    const choose = [...window.document.querySelectorAll("button")].find(
      (button) => button.textContent === "Choose",
    );
    choose?.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    await settle(300);
    expect(audio.oscillators.length).toBeGreaterThan(before);
  });
});
