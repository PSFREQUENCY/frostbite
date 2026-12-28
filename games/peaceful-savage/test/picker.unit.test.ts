// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { takeInHand } from "../src/in-hand.ts";
import { createPicker, type Picker } from "../src/page/picker.ts";
import { namesOf } from "../src/page/pads.ts";
import { byId, loadPage } from "./support/dom.ts";
import { pad } from "./support/pads.ts";

let picker: Picker;
const pressed: string[] = [];
const note = (event: Event): void => {
  if (event.target instanceof HTMLElement) pressed.push(event.target.id);
};
const picked = (): string | undefined =>
  document.querySelector('[data-picked="true"]')?.id;
const go = (by: number, times: number): (string | undefined)[] =>
  Array.from({ length: times }, () => {
    picker.step(by);
    return picked();
  });

beforeEach(() => {
  loadPage();
  takeInHand(namesOf(pad()));
  picker = createPicker();
  pressed.length = 0;
  document.body.addEventListener("click", note);
});
afterEach(() => {
  document.body.removeEventListener("click", note);
  takeInHand(null);
});

describe("the highlight a controller has for a pointer", () => {
  it("reaches everything a card can do, one at a time, and presses it", () => {
    byId("card-panel").hidden = false;
    expect(picker.where()).toBe("over");
    expect(go(1, 3)).toEqual(["card-share", "card-download", "card-close"]);
    expect(document.querySelectorAll("[data-picked]")).toHaveLength(1);
    expect(go(-1, 1)).toEqual(["card-download"]);
    expect(picker.press()).toBe(true);
    expect(pressed).toEqual(["card-download"]);
    // Round from either end.
    expect(go(-1, 2)).toEqual(["card-share", "card-each"]);
    expect(go(1, 1)).toEqual(["card-share"]);
  });

  it("takes the box beside the words off and puts it on", () => {
    byId("card-panel").hidden = false;
    const each = byId<HTMLInputElement>("card-each");
    each.checked = true;
    go(-1, 1);
    picker.press();
    expect(each.checked).toBe(false);
  });

  it("goes through the backpack before it comes to the way out, and keeps it open", () => {
    byId("pack-panel").hidden = false;
    byId("pack-treasures").innerHTML =
      '<li><button id="one">One</button></li><li><button disabled>Not yet</button></li><li><button id="two">Two</button></li>';
    let looked = 0;
    byId("pack-panel").addEventListener("picked", () => (looked += 1));
    expect(picker.where()).toBe("pack");
    expect(go(1, 3)).toEqual(["one", "two", "pack-close"]);
    expect(looked).toBe(3);
    // A card opened over it is on top.
    byId("card-panel").hidden = false;
    expect(picker.where()).toBe("over");
    expect(picker.press()).toBe(false);
    expect(go(1, 1)).toEqual(["card-share"]);
  });

  it("has nothing to press during a film", () => {
    byId("film").hidden = false;
    expect(picker.where()).toBe("film");
    expect(go(1, 1)).toEqual([undefined]);
    expect(picker.press()).toBe(false);
  });

  it("lands only on what a player can see and use", () => {
    byId<HTMLButtonElement>("start").disabled = false;
    byId("next").setAttribute("aria-hidden", "true");
    // A new sound button stands before them on the page, and comes after them here.
    byId("sound").innerHTML = '<button id="music">Music</button>';
    expect(go(1, 4)).toEqual(["start", "previous", "music", "start"]);
  });

  it("goes when it is let go of, and when the player goes over to the keys", () => {
    go(1, 1);
    picker.drop();
    expect(picked()).toBeUndefined();
    go(1, 1);
    takeInHand(null);
    expect(picked()).toBeUndefined();
  });
});
