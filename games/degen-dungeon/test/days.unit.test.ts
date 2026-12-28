// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { createDays } from "../src/page/days.ts";
import { afterDay, freshProgress } from "../src/progress.ts";
import { dayNames, daysLeftLine } from "../src/script/days.ts";
import { started } from "./support/replay.ts";

describe("the seven days", () => {
  it("show a pip for each day over the picture, the day played filling as its clock runs, and how many are left", () => {
    const list = document.createElement("ol");
    const days = createDays(list);
    days.render(3, 5, 0.42);
    const pips = [...list.querySelectorAll<HTMLElement>(".day")];
    expect(pips.map((pip) => pip.dataset.state)).toEqual([
      "done",
      "done",
      "today",
      "open",
      "open",
      "ahead",
      "ahead",
    ]);
    expect(pips.map((pip) => pip.querySelector("b")?.style.width)).toEqual([
      "100%",
      "100%",
      "40%",
      "0%",
      "0%",
      "0%",
      "0%",
    ]);
    expect(pips[6]?.title).toBe(dayNames[6]);
    expect(list.querySelector(".days-left")?.textContent).toBe(
      "The Mania · Day 3 of 7, 4 to go",
    );
    days.render(3, 5, 0.42);
    days.render(9, 7);
    expect(list.querySelector(".days-left")?.textContent).toBe(
      "Morning After · Last day",
    );
    expect(daysLeftLine(1)).toBe("Day 1 of 7, 6 to go");
  });

  it("move on after a day played to nightfall, and start over after a day caught", () => {
    const day = started(1, 7, 1);
    expect(
      (["timeout", "vested", "frozen"] as const).map(
        (cause) => afterDay(freshProgress, { ...day, cause }).progress.day,
      ),
    ).toEqual([2, 1, 1]);
  });
});
