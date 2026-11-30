import { describe, expect, it } from "vitest";

import { bandsPerPeak } from "../src/rules/constants.ts";
import type { World } from "../src/rules/types.ts";
import {
  freshUi,
  onKey,
  onTap,
  selectables,
  titleOf,
  type Ui,
} from "../src/page/director.ts";
import { perform } from "../src/page/perform.ts";
import {
  deedRing,
  goodsRing,
  wheelRing,
  optionPlaces,
  type Ring,
} from "../src/screen/rings.ts";
import { sceneOf } from "../src/screen/scene.ts";
import { createRunSession } from "../src/session.ts";
import { away, begin, shaped, testSeed } from "./support/worlds.ts";

const world = begin();
const model = sceneOf(world, null);
const key = (
  action: Parameters<typeof onKey>[3],
  ui: Ui = freshUi,
  at: World = world,
) => onKey(at, sceneOf(at, ui.selected), ui, action);
const listening = shaped(world, (copy) => {
  copy.communion = { answers: [], archon: 0, asked: [-1, -1, -1] };
  copy.climb = { band: bandsPerPeak, peak: 0 };
});
const open = (
  ring: Ring | null,
  chosen = 0,
  selected: number | null = null,
): Ui => ({ ...freshUi, chosen, ring, selected });
const tapOption = (ring: Ring, option: number) => {
  const place = optionPlaces(ring)[option] ?? { x: 0, y: 0 };
  return onTap(world, model, open(ring), place, { kind: "ground" });
};

describe("the keys", () => {
  it("answer the Archon with 1 to 4 at a summit", () => {
    expect(key("season", freshUi, listening)).toMatchObject({
      choice: { kind: "wait", span: "season" },
    });
    expect(key("deed3", freshUi, listening)).toMatchObject({
      choice: { answer: 2, kind: "commune" },
      kind: "choice",
    });
  });

  it("walk the compass, climb on a mountain, and turn the wheel, dig, seal and open things", () => {
    expect(key("northEast")).toMatchObject({
      choice: { dir: 1, kind: "travel" },
    });
    const high = shaped(
      world,
      (copy) => void (copy.climb = { band: 2, peak: 0 }),
    );
    expect(key("north", freshUi, high)).toMatchObject({
      choice: { dir: 1, kind: "climb" },
    });
    expect(key("south", freshUi, high)).toMatchObject({
      choice: { dir: -1, kind: "climb" },
    });
    expect(key("up")).toMatchObject({ choice: { dir: 1, kind: "climb" } });
    expect(key("down")).toMatchObject({ choice: { dir: -1, kind: "climb" } });
    expect(key("year")).toMatchObject({
      choice: { kind: "wait", span: "year" },
    });
    expect(key("dig")).toMatchObject({ choice: { kind: "dig" } });
    expect(key("history")).toEqual({ kind: "history" });
    expect(key("speak")).toEqual({ kind: "speak" });
    expect(key("pause")).toEqual({ kind: "ui", ui: freshUi });
    const armed = key("seal");
    expect(armed).toMatchObject({
      kind: "ui",
      line: "Seal the chronicle? Choose Seal again to end it for good.",
    });
    if (armed.kind !== "ui") throw new Error("not armed");
    expect(key("seal", armed.ui)).toMatchObject({
      choice: { kind: "seal" },
      kind: "choice",
      ui: { sealArmed: false },
    });
  });

  it("choose who to deal with, do a deed to them, and say who first when nobody is chosen", () => {
    expect(selectables(world)).toEqual([
      0, 1, 2, 3, 4, 5, -1, -2, -3, -4, -5, -6,
    ]);
    expect(selectables(away(world))).toEqual([]);
    expect(key("next")).toMatchObject({ ui: { selected: 0 } });
    expect(key("previous")).toMatchObject({ ui: { selected: -6 } });
    expect(key("next", { ...freshUi, selected: -6 })).toMatchObject({
      ui: { selected: 0 },
    });
    expect(key("next", freshUi, away(world))).toEqual({
      kind: "ui",
      ui: freshUi,
    });
    expect(key("deed3")).toMatchObject({
      line: "Choose someone first: the [ and ] keys, or a click.",
    });
    const wren = { ...freshUi, selected: 2 };
    expect(key("deed4", wren)).toMatchObject({
      choice: { good: "", kind: "act", target: 2, verb: "teach" },
    });
    expect(key("deed2", wren)).toMatchObject({
      kind: "ui",
      ui: { ring: { title: "Trade with Wren" } },
    });
    expect(key("deed2", { ...freshUi, selected: 0 })).toMatchObject({
      line: "They have nothing to sell.",
    });
  });

  it("open a ring by the wanderer or the chosen one, step round it, pick from it and close it", () => {
    const walk = key("ring");
    expect(walk).toMatchObject({ ui: { ring: { title: "Walk" } } });
    const deeds = key("start", { ...freshUi, selected: 2 });
    if (deeds.kind !== "ui" || deeds.ui.ring === null)
      throw new Error("no ring");
    expect(deeds.ui.ring.title).toBe("Wren, the baker");
    const ring = deeds.ui.ring;
    expect(key("east", open(ring, 7))).toMatchObject({ ui: { chosen: 0 } });
    expect(key("previous", open(ring, 0))).toMatchObject({ ui: { chosen: 7 } });
    expect(key("ring", open(ring, 2, 2))).toMatchObject({
      choice: { target: 2, verb: "offer" },
      kind: "choice",
    });
    expect(key("start", open(ring, 1, 2))).toMatchObject({
      ui: { ring: { title: "Trade with Wren" } },
    });
    expect(key("close", open(ring, 0, 2))).toMatchObject({
      ui: { ring: null, selected: 2 },
    });
    expect(key("close", { ...freshUi, selected: 2 })).toMatchObject({
      ui: { selected: null },
    });
  });
});

describe("a tap", () => {
  it("picks from an open ring, closes it outside, and asks twice before sealing", () => {
    const wheel = wheelRing(800, 300);
    expect(tapOption(wheel, 1)).toMatchObject({
      choice: { kind: "wait", span: "year" },
    });
    expect(tapOption(wheel, 3)).toEqual({ kind: "history" });
    expect(tapOption(wheel, 4)).toMatchObject({ ui: { sealArmed: true } });
    expect(
      onTap(world, model, open(wheel), { x: 800, y: 300 }, { kind: "sky" }),
    ).toMatchObject({ ui: { ring: null } });
    const deeds = deedRing(0, "Varo", 800, 450);
    expect(tapOption(deeds, 1)).toMatchObject({
      line: "They have nothing to sell.",
    });
    const wares = goodsRing(world, 4, 800, 450);
    if (wares === null) throw new Error("no wares");
    expect(tapOption(wares, 0)).toMatchObject({
      choice: { good: "pitons", target: 4, verb: "trade" },
    });
    expect(
      onKey(world, model, open({ ...wheel, options: [] }, 3), "ring"),
    ).toMatchObject({ ui: { ring: null } });
  });

  it("opens deeds on a soul or a work, the wheel on the sky, the walk on the ground, and answers at a summit", () => {
    const at = { x: 800, y: 600 };
    expect(
      onTap(world, model, freshUi, at, { id: 3, kind: "person" }),
    ).toMatchObject({
      ui: { ring: { title: "Ansel, the child" }, selected: 3 },
    });
    expect(
      onTap(world, model, freshUi, at, { index: 0, kind: "work" }),
    ).toMatchObject({ ui: { selected: -1 } });
    expect(onTap(world, model, freshUi, at, { kind: "sky" })).toMatchObject({
      ui: { ring: { title: expect.any(String) } },
    });
    expect(
      onTap(world, model, { ...freshUi, selected: 2 }, at, { kind: "ground" }),
    ).toMatchObject({ ui: { ring: { title: "Walk" }, selected: null } });
    const summit = sceneOf(listening, null);
    expect(
      onTap(listening, summit, freshUi, at, { kind: "sigil", stance: 3 }),
    ).toMatchObject({ choice: { answer: 3 } });
    expect(onTap(listening, summit, freshUi, at, { kind: "sky" })).toEqual({
      kind: "ui",
      ui: freshUi,
    });
    expect(onTap(listening, summit, freshUi, at, { kind: "ground" })).toEqual({
      kind: "ui",
      ui: freshUi,
    });
  });

  it("names a soul, a work and the place itself", () => {
    expect(titleOf(world, 2)).toBe("Wren, the baker");
    expect(titleOf(world, -1)).toBe("The mill");
    expect(titleOf(world, -7)).toBe("Wynbrook");
    expect(titleOf(world, 99)).toBe("");
    expect(titleOf(away(world), -7)).toBe("");
  });
});

describe("a choice carried to the session", () => {
  it("asks the rules for each kind, and refuses what only the page can do", () => {
    const session = createRunSession({ seed: testSeed });
    expect(
      perform(session, { good: "", kind: "act", target: -7, verb: "protect" }),
    ).toEqual({ ok: true });
    expect(perform(session, { dir: 1, kind: "climb" }).ok).toBe(false);
    expect(perform(session, { answer: 0, kind: "commune" }).ok).toBe(false);
    expect(perform(session, { kind: "dig" })).toEqual({ ok: true });
    expect(perform(session, { kind: "wait", span: "season" })).toEqual({
      ok: true,
    });
    expect(perform(session, { dir: 4, kind: "travel" })).toEqual({ ok: true });
    for (const kind of ["goods", "history"] as const)
      expect(
        perform(session, kind === "goods" ? { kind, target: 2 } : { kind }),
      ).toEqual({
        ok: false,
        reason: "that is not a choice the world can make",
      });
    expect(perform(session, { kind: "seal" })).toEqual({ ok: true });
    expect(session.state().ended).toBe(true);
  });
});
