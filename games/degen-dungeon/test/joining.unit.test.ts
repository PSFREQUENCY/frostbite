import { GameHostError } from "@frostbite/game-sdk/client";
import { describe, expect, it } from "vitest";

import { join } from "../src/page/connect.ts";
import { freshProgress } from "../src/progress.ts";
import { buildNotices } from "../src/view/notices.ts";
import { screens } from "../src/view/pavement.ts";

type Client = Parameters<typeof join>[0];
const failing = (error: Error): Client =>
  ({ ready: () => Promise.reject(error) }) as unknown as Client;

describe("joining the platform", () => {
  it("goes on with a fresh save and no platform when that fails, saying which way it did", async () => {
    const plain = await join(failing(new Error("gone")), true);
    expect(plain.play).toBeNull();
    expect(plain.progress).toEqual(freshProgress);
    expect(plain.status).toContain("still play");
    const said = await join(
      failing(new GameHostError("unavailable", "no")),
      true,
    );
    expect(said.status).toContain("unavailable");
    expect([said.collected.size, said.hows.size, said.titles.size]).toEqual([
      0, 0, 0,
    ]);
  });
});

describe("what stands by the streets", () => {
  it("has a screen by every crossroads, a picture on both its sides", () => {
    expect(screens.length).toBeGreaterThan(12);
    const boards = buildNotices().children.filter(
      ({ name }) => name === "street-board",
    );
    expect(boards).toHaveLength(screens.length * 2);
  });
});
