import { Color, MeshPhysicalMaterial, MeshStandardMaterial } from "three";

import type { Somebody } from "../town.ts";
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

// Satin, its sheen sliding over the folds. A skirt of it is laid from waist (1) to hem (0), with a border worked round it in gold.
const satin = (border: boolean) => ({
  colour: `
  float weave_ = soft_(vRest * vec3(700.0, 190.0, 700.0)) * 0.5 + soft_(vRest * 50.0) * 0.5;
  diffuseColor.rgb *= 0.84 + 0.3 * weave_;
  float gold_ = 0.0;${
    border
      ? `
  float v_ = vUv.y;
  float leaf_ = abs(fract(vUv.x * 17.0) - 0.5) * 2.0;
  gold_ = max(line_(v_ - 0.012, 0.009), line_(v_ - 0.04, 0.003));
  gold_ = max(gold_, line_(v_ - 0.062 - leaf_ * leaf_ * 0.03, 0.0035));
  gold_ = max(gold_, line_(v_ - 0.112, 0.0025));
  diffuseColor.rgb = mix(diffuseColor.rgb, trim, gold_);`
      : ""
  }`,
  glow: `
  {
    float lean_ = 1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
    totalEmissiveRadiance += diffuseColor.rgb * (0.03 + 0.24 * pow(lean_, 2.0)) + trim * gold_ * 0.08;
  }`,
  head: "uniform vec3 trim;",
  rough: 0.4,
  sheen: 0.45,
  surface:
    "roughnessFactor = mix(roughnessFactor, 0.28, gold_); metalnessFactor = mix(metalnessFactor, 0.9, gold_);",
});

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

export function clothsOf(hero: Somebody, tone: Tone, uniform?: Wear): Cloths {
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
  const wear: Readonly<Record<Somebody, () => Omit<Cloths, "jacket">>> = {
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
    // Miss Mirinda's two-piece, turquoise, the skirt with a border of gold.
    mirinda: () => ({
      bottom: cloth(tone, "satin-border", "#0f9d90", satin(true)),
      top: cloth(tone, "satin", "#0f9d90", satin(false)),
    }),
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
