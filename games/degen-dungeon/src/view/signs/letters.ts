import { Group, Matrix4, Quaternion, Vector3 } from "three";

import { many, type KitName, type Placed } from "../kit/kit.ts";
import widths from "./data/widths.json" with { type: "json" };

// Names in channel letters: every letter a metal can with a lit face, cut in Blender (`art/kit/signs.py`), standing off the wall. All the
// city's are drawn together, a letter at a time, however many names there are.
const wide: Readonly<Record<string, number>> = widths;
const marks: Readonly<Record<string, KitName>> = {
  "!": "glyph-bang",
  "%": "glyph-percent",
  "&": "glyph-and",
  "'": "glyph-quote",
  "*": "glyph-star",
  ",": "glyph-comma",
  "-": "glyph-dash",
  ".": "glyph-stop",
  ":": "glyph-colon",
  "?": "glyph-query",
};
const isGlyph = (name: string): name is KitName =>
  /^glyph-[A-Z0-9]$/u.test(name);
const modelOf = (letter: string): KitName | null => {
  const name = `glyph-${letter}`;
  return isGlyph(name) ? name : (marks[letter] ?? null);
};
// How wide a name is with capitals a metre tall.
export const lengthOf = (text: string): number =>
  [...text.toUpperCase()].reduce((sum, letter) => sum + (wide[letter] ?? 0), 0);

export interface Letters {
  // A name about a point, facing `turn`, its capitals `tall` metres or as much less as keeps it `most` wide. Says how tall and wide it is.
  add(
    text: string,
    at: readonly [number, number, number],
    turn: number,
    tall: number,
    most: number,
    colour: string,
  ): { readonly tall: number; readonly wide: number };
  // Draws every name, those within `reach` metres.
  build(name: string, reach?: number): Group;
}
const up = new Vector3(0, 1, 0);

export function createLetters(): Letters {
  const found = new Map<KitName, Placed[]>();
  return {
    add(text, [x, y, z], turn, tall, most, colour) {
      const long = lengthOf(text);
      const size = Math.min(tall, most / Math.max(0.1, long));
      const face = new Quaternion().setFromAxisAngle(up, turn);
      const scale = new Vector3(size, size, Math.max(size, 0.6));
      let along = (-long * size) / 2;
      for (const letter of text.toUpperCase()) {
        const model = modelOf(letter);
        if (model !== null) {
          const place = new Vector3(along, -size / 2, 0)
            .applyQuaternion(face)
            .add(new Vector3(x, y, z));
          const list = found.get(model) ?? [];
          found.set(model, list);
          list.push([new Matrix4().compose(place, face, scale), colour]);
        }
        along += (wide[letter] ?? 0) * size;
      }
      return { tall: size, wide: long * size };
    },
    build(name, reach = 150) {
      const root = new Group();
      root.name = name;
      for (const [model, places] of found)
        root.add(many(model, places, false, reach));
      return root;
    },
  };
}
