import { afterEach, describe, expect, it } from "vitest";

import { actName, byHand, takeInHand } from "../src/in-hand.ts";
import { noteFor } from "../src/page/buttons.ts";
import { acts, answersOf, kindOf, namesOf, placeOf } from "../src/page/pads.ts";
import { panelCopy } from "../src/script/cards.ts";
import { filmWords } from "../src/script/films.ts";
import { examineWords } from "../src/script/finds.ts";
import { arrowLines } from "../src/script/onward.ts";
import { pressOf } from "../src/script/press.ts";
import { firstLines, type Line } from "../src/script/speech.ts";
import { breathSteps, chooseSteps } from "../src/script/steps.ts";
import { handTips } from "../src/script/tips.ts";
import { resultOf } from "../src/screen/result.ts";
import { led } from "./support/states.ts";
import { joystick, pad } from "./support/pads.ts";

const said = ({ touch, words }: Line): string => byHand(words, touch ?? words);
afterEach(() => takeInHand(null));

describe("the family's words, with a controller in hand", () => {
  it("name its own buttons", () => {
    takeInHand(namesOf(pad()));
    expect(actName()).toBe("X");
    expect(said(pressOf("tree").first)).toBe(
      "This is it. Press [X] and I'll put my hand on the tree.",
    );
    expect(said(breathSteps.in)).toBe("Breathe in with me. Hold [X] down.");
    expect(said(chooseSteps.family)).toBe(
      "[LB] or [RB]? Say what's kind and true.",
    );
    expect(said(handTips.dim)).toBe(
      "My spark's getting low. Press [RB], then hold [X], and I'll take a slow breath.",
    );
    expect(said(handTips.practise)).toBe(
      "Press [RB] and we'll practise our hand-keys. It makes us stronger.",
    );
    expect(byHand(...filmWords.skip)).toBe("[X] Skip");
    expect(byHand(...panelCopy.play)).toBe("[X] Keep playing");
    expect(byHand(...examineWords.hint)).toContain("[RT] looks closer");
  });

  it("push a stick where the arrows are pressed", () => {
    takeInHand(namesOf(pad([], [], { id: "DualSense Wireless Controller" })));
    expect(said(firstLines.start)).toBe(
      "We're home, but all the colour's gone. Push the [stick] and I'll walk.",
    );
    expect(said(arrowLines.tree)).toBe("This way! Walk with the [stick].");
    expect(said(handTips.jump)).toMatch(/^Press \[✕\]/u);
  });

  it("are the keyboard's again once it is put down", () => {
    takeInHand(namesOf(joystick([], [])));
    expect(said(handTips.hug)).toContain("[button 4]");
    takeInHand(null);
    expect(said(handTips.hug)).toContain("[H]");
    expect(actName()).toBe("E");
  });

  it("say under the picture, and after a run, what its buttons do", () => {
    expect(noteFor("ready")).toContain("A controller or a joystick works too");
    takeInHand(namesOf(pad([], [], { id: "Pro Controller (057e 2009)" })));
    expect(noteFor("ready")).toContain("B starts");
    expect(noteFor("running")).toContain("Y acts, or breathes in");
    expect(noteFor("running")).not.toContain("[");
    expect(resultOf(led(), 0, false).rows.at(-1)?.text).toBe(
      "PRESS + TO GO AGAIN",
    );
  });

  it("have a name for every button of every make, no two the same", () => {
    for (const id of ["Xbox", "DualSense", "Nintendo Switch Pro Controller"]) {
      const { 1: one, 2: two, ...rest } = namesOf(pad([], [], { id }));
      expect([one, two]).toEqual([rest.Shift, rest[7]]);
      expect(Object.values(rest)).not.toContain("?");
      expect(new Set(Object.values(rest)).size).toBe(acts.length);
    }
  });
});

describe("a pad, as a browser tells of it", () => {
  it("is known for what it is", () => {
    expect(kindOf(pad())).toBe("standard");
    expect(kindOf(joystick([], []))).toBe("joystick");
    const old = pad([], [], { id: "USB Gamepad", mapping: "" });
    expect(kindOf(old)).toBe("old");
    expect(placeOf(old, "act")).toBe(0);
  });

  it("answers with its first two buttons where it has none to spare", () => {
    const few = joystick([], [], 4);
    expect(answersOf(few)).toEqual(["act", "jump"]);
    expect(namesOf(few)[1]).toBe("button 1");
    expect(namesOf(few).Shift).toBe("stick right over");
  });
});
