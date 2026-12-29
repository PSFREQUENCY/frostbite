import { Sprite, SpriteMaterial, type Vector3 } from "three";

import { pictureOf } from "./signs/pen.ts";
import { words } from "./signs/print.ts";

// The name of a trick over the rider's head as they land it: painted big, slapped on at a tilt, rising and gone in a second and a bit.
// One straight after another is a line of them, and the count goes up with it.
export interface TrickWords {
  readonly sprite: Sprite;
  show(trick: string | null, at: Vector3 | null, seconds: number): void;
}
const lasts = 1.35;
const chained = 2.6;
const inks = ["#ffd23e", "#5beac6", "#ff6f91", "#8fd3ff"];

export function buildTrickWords(): TrickWords {
  const looks = new Map<string, SpriteMaterial>();
  const lookOf = (text: string, ink: string): SpriteMaterial => {
    const known = looks.get(text);
    if (known !== undefined) return known;
    // (Only so many are kept: a new line of tricks starts over.)
    if (looks.size > 40) {
      for (const old of looks.values()) {
        old.map?.dispose();
        old.dispose();
      }
      looks.clear();
    }
    const made = new SpriteMaterial({
      depthTest: false,
      map: pictureOf(640, 160, (pen, w, h) => {
        pen.clearRect(0, 0, w, h);
        pen.translate(w / 2, h / 2);
        pen.rotate(-0.05);
        words(pen, text, "Permanent Marker", "#0b0d14", 5, 7, w * 0.9, h * 0.6);
        words(pen, text, "Permanent Marker", ink, 0, 0, w * 0.9, h * 0.6);
      }),
      transparent: true,
    });
    looks.set(text, made);
    return made;
  };
  const sprite = new Sprite();
  sprite.name = "trick-words";
  sprite.visible = false;
  sprite.renderOrder = 30;
  let [began, line] = [-9, 0];
  return {
    show(trick, at, seconds) {
      if (trick !== null) {
        line = seconds - began < chained ? line + 1 : 1;
        began = seconds;
        sprite.material = lookOf(
          line > 1 ? `${trick} ×${String(line)}` : trick,
          inks[line % inks.length] ?? "#ffd23e",
        );
      }
      const part = (seconds - began) / lasts;
      sprite.visible = at !== null && part >= 0 && part < 1;
      if (at === null || !sprite.visible) return;
      // On with a slap, up a little, and out.
      const size = 1 + 0.5 * Math.max(0, 1 - part * 9);
      sprite.position.copy(at);
      sprite.position.y += 0.35 + part * 0.5;
      sprite.scale.set(2.6 * size, 0.65 * size, 1);
      sprite.material.opacity = Math.min(1, (1 - part) * 3);
    },
    sprite,
  };
}
