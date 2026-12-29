import { Color, MeshPhysicalMaterial, MeshStandardMaterial } from "three";

import type { PersonId } from "../town.ts";
import { matter } from "../matter.ts";
import type { Tone } from "../palette.ts";

// The cloth each of them wears, worked out thread by thread from where a point is on the cloth: Daddy's waffle-knit henley and twill
// trousers, Mama's satin with its gold, Kai's star-and-moon flannel, Zora's fleece.
const colourOf = (name: string) => ({ value: new Color(name) });

const cloth = (
  tone: Tone,
  key: string,
  colour: string,
  extra: {
    readonly colour: string;
    readonly glow?: string;
    readonly head?: string;
    readonly rough?: number;
    readonly sheen?: number;
    readonly soft?: string;
    readonly surface: string;
  },
): MeshStandardMaterial =>
  matter(
    new MeshPhysicalMaterial({
      color: colour,
      roughness: extra.rough ?? 0.92,
      sheen: extra.sheen ?? 0.5,
      sheenColor: extra.soft ?? colour,
      sheenRoughness: 0.55,
      side: 2,
      vertexColors: true,
    }),
    tone,
    {
      colour: extra.colour,
      ...(extra.glow === undefined ? {} : { glow: extra.glow }),
      ...(extra.head === undefined ? {} : { head: extra.head }),
      key: `cloth-${key}`,
      laid: true,
      surface: extra.surface,
      uniforms: { trim: colourOf("#e2ad47") },
    },
  );

// Small ridges and pits of a waffle knit, sixteen to a hand's width.
const waffle = {
  colour: `
  vec2 w_ = vUv * vec2(15.0, 15.0);
  float fine_ = seen_(w_);
  vec2 cell_ = abs(fract(w_) - 0.5) * 2.0;
  float high_ = max(smoothstep(0.35, 0.95, cell_.x), smoothstep(0.35, 0.95, cell_.y));
  diffuseColor.rgb *= mix(0.9, 0.72 + 0.36 * high_, fine_) * (0.93 + 0.14 * cloud_(vRest * 26.0));`,
  surface: "normal = bent_(normal, high_ * 0.0011 * fine_, 1.0);",
};
const twill = {
  colour: `
  vec2 w_ = vUv * 44.0;
  float fine_ = seen_(w_);
  float high_ = 0.5 + 0.5 * sin((w_.x + w_.y) * 6.2832);
  diffuseColor.rgb *= mix(0.94, 0.82 + 0.24 * high_, fine_) * (0.86 + 0.28 * cloud_(vRest * 14.0));`,
  surface: "normal = bent_(normal, high_ * 0.00028 * fine_, 1.0);",
};
const fleece = {
  colour: `
  float high_ = cloud_(vRest * 210.0);
  diffuseColor.rgb *= 0.86 + 0.26 * high_;`,
  sheen: 0.9,
  surface: "normal = bent_(normal, high_ * 0.0016, 1.0);",
};

// Mama's satin, its sheen sliding over the folds. Her skirt is laid from waist (1) to hem (0), its border gold.

export interface Cloths {
  readonly bottom: MeshStandardMaterial;
  readonly jacket: MeshStandardMaterial;
  readonly top: MeshStandardMaterial;
}

// A uniform over whatever someone usually wears: a top and trousers in colours of its own.
export interface Wear {
  readonly bottom: string;
  readonly top: string;
}

export function clothsOf(hero: PersonId, tone: Tone, uniform?: Wear): Cloths {
  const jacket = matter(
    new MeshPhysicalMaterial({
      clearcoat: 0.2,
      clearcoatRoughness: 0.5,
      roughness: 0.66,
      sheen: 0.12,
      sheenColor: "#8d7bd0",
      side: 2,
      vertexColors: true,
    }),
    tone,
    { ...twill, key: "jacket-twill", laid: true },
  );
  const woven = (bottom: string, top: string) => () => ({
    bottom: cloth(tone, "twill", bottom, { ...twill, sheen: 0.25 }),
    top: cloth(tone, "waffle", top, waffle),
  });
  // What each of Nakasato's townspeople wears (`art/people/cast.py`): Kojo's work shirt and trousers, Ama's shop shirt and wide trousers,
  // Dayo's neon hoodie and joggers, and Rosa's teal cardigan and wide trousers.
  const wear: Readonly<Record<PersonId, () => Omit<Cloths, "jacket">>> = {
    ama: () => ({
      bottom: cloth(tone, "twill", "#4a2440", { ...twill, sheen: 0.25 }),
      top: cloth(tone, "waffle", "#ff5d9e", waffle),
    }),
    dayo: () => ({
      bottom: cloth(tone, "fleece", "#2a2f45", fleece),
      top: cloth(tone, "fleece", "#56f5a6", fleece),
    }),
    kojo: () => ({
      bottom: cloth(tone, "twill", "#2b3550", { ...twill, sheen: 0.25 }),
      top: cloth(tone, "waffle", "#2f6fb5", waffle),
    }),
    rosa: () => ({
      bottom: cloth(tone, "twill", "#1f4f5a", { ...twill, sheen: 0.25 }),
      top: cloth(tone, "waffle", "#3fd0c9", waffle),
    }),
    arjun: woven("#3b3a36", "#2f7d6b"),
    conor: woven("#4a3d30", "#5d6b4a"),
    freya: woven("#2f3b52", "#3a6ea5"),
    kenji: () => ({
      bottom: cloth(tone, "fleece", "#3a3f4c", fleece),
      top: cloth(tone, "fleece", "#23262e", fleece),
    }),
    lucia: woven("#1d1b22", "#c8323c"),
    mateo: woven("#3a4a63", "#e9e2d0"),
    mei: woven("#2f6f62", "#efe6da"),
    priya: woven("#7a1f4a", "#e08a1e"),
  };
  if (uniform !== undefined)
    return {
      bottom: cloth(tone, "twill", uniform.bottom, { ...twill, sheen: 0.2 }),
      jacket,
      top: cloth(tone, "waffle", uniform.top, waffle),
    };
  return { jacket, ...wear[hero]() };
}

// Things sewn on: ribbed knit (its ribs counted along each cuff), plain cloth, metal, leather, and what shines (buttons, beads).
export function sewn(
  tone: Tone,
): Readonly<Record<string, MeshStandardMaterial>> {
  const knit = matter(
    new MeshPhysicalMaterial({
      roughness: 0.95,
      sheen: 0.6,
      sheenRoughness: 0.6,
      side: 2,
      vertexColors: true,
    }),
    tone,
    {
      colour: `
  float fine_ = seen_(vUv.xx);
  float high_ = 0.5 + 0.5 * cos(vUv.x * 6.2832);
  diffuseColor.rgb *= mix(0.85, 0.55 + 0.6 * high_, fine_) * (0.92 + 0.16 * soft_(vRest * 500.0));`,
      key: "knit",
      laid: true,
      surface: "normal = bent_(normal, high_ * 0.0016 * fine_, 1.0);",
    },
  );
  const plain = matter(
    new MeshPhysicalMaterial({
      roughness: 0.9,
      sheen: 0.6,
      sheenRoughness: 0.6,
      side: 2,
      vertexColors: true,
    }),
    tone,
    {
      colour:
        "float high_ = cloud_(vRest * 210.0);\n  diffuseColor.rgb *= 0.86 + 0.26 * high_;",
      key: "plain-cloth",
      surface: "normal = bent_(normal, high_ * 0.0012, 1.0);",
    },
  );
  const metal = matter(
    new MeshStandardMaterial({
      emissive: "#5a3206",
      envMapIntensity: 1.6,
      metalness: 1,
      roughness: 0.24,
      vertexColors: true,
    }),
    tone,
    { key: "metal" },
  );
  const shine = matter(
    new MeshPhysicalMaterial({
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      roughness: 0.35,
      vertexColors: true,
    }),
    tone,
    { key: "shine" },
  );
  const leather = matter(
    new MeshPhysicalMaterial({
      clearcoat: 0.25,
      clearcoatRoughness: 0.4,
      roughness: 0.55,
      side: 2,
      vertexColors: true,
    }),
    tone,
    {
      colour:
        "float high_ = cloud_(vRest * 170.0);\n  diffuseColor.rgb *= 0.8 + 0.36 * cloud_(vRest * 24.0) + 0.06 * high_;",
      key: "leather",
      surface:
        "normal = bent_(normal, high_ * 0.0009, 1.0);\n  roughnessFactor = clamp(roughnessFactor + (high_ - 0.5) * 0.3, 0.2, 1.0);",
    },
  );
  return {
    cloth: plain,
    cuffs: knit,
    jacketKnit: knit,
    jacketMetal: metal,
    knit,
    metal,
    shine,
    shoes: leather,
  };
}
