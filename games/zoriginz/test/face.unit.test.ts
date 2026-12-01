// @vitest-environment jsdom
import {
  Group,
  Mesh,
  MeshToonMaterial,
  Object3D,
  Skeleton,
  Bone,
  Vector3,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from "three";
import { afterEach, describe, expect, it, vi } from "vitest";

import { buildFace } from "../src/view/body/face.ts";
import { wandererLook, type Look } from "../src/view/body/look.ts";
import { noise } from "../src/view/body/pigments.ts";
import { buildPortrait } from "../src/view/body/portrait.ts";
import { headOf, layoutOf, type HeadShape } from "../src/view/body/sculpt.ts";
import { headGeometry, paintedFaces } from "../src/view/body/skull.ts";
import { taperedTube } from "../src/view/body/taper.ts";
import {
  inkMaterial,
  inked,
  inkedSkin,
  ramp,
  toon,
} from "../src/view/body/toon.ts";
import { wrap } from "../src/view/body/wrap.ts";
import { recording2d } from "./support/canvas.ts";

const grown: HeadShape = {
  cheeks: 0.2,
  chin: 1.08,
  jaw: 0.5,
  point: 0.3,
  wide: 0.84,
  young: 0,
};
const small: HeadShape = { ...grown, cheeks: 0.8, chin: 0.92, young: 1 };
const base = wandererLook(5, 1);
const looks: readonly Look[] = [
  { ...base, beard: true, feminine: 0, hair: "afro" },
  { ...base, beard: false, feminine: 1, hair: "puffs" },
  { ...base, age: "child", face: small, feminine: 0 },
  { ...base, age: "elder", beard: true, feminine: 1, hair: "wrap" },
];

// The canvases the faces are painted on record what is painted on them.
function paintable(): { calls: () => number } {
  const { context, painted } = recording2d();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(((
    kind: string,
  ) =>
    kind === "2d"
      ? context
      : null) as unknown as HTMLCanvasElement["getContext"]);
  return { calls: () => painted.calls.length };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("a sculpted head", () => {
  it("is worked out once for a shape, solid at its heart and with skin all round", () => {
    const head = headOf(grown);
    expect(headOf(grown)).toBe(head);
    expect(head.distance(head.skull.centre)).toBeLessThan(0);
    expect(head.distance(new Vector3(0, 0, 3))).toBeGreaterThan(0);
    const ahead = head.surface(new Vector3(0, 0, 1));
    expect(ahead.z).toBeGreaterThan(0.8);
    // The plain head has no hollows: its skin in front of an eye stands further out than the eye's seat.
    const eye = head.eye(1).centre;
    const toward = eye
      .clone()
      .sub(new Vector3(0, -0.25, 0.08))
      .normalize();
    expect(head.surface(toward, new Vector3(), true).z).toBeGreaterThan(
      head.surface(toward).z - 1e-6,
    );
    expect(head.eye(-1).centre.x).toBeCloseTo(-eye.x);
    expect(head.ear(1).at.x).toBeGreaterThan(0.5);
    expect(head.ear(-1).at.x).toBeLessThan(-0.5);
  });

  it("sets a child's eyes lower and bigger, and its chin nearer", () => {
    const [adult, child] = [layoutOf(grown), layoutOf(small)];
    expect(child.eyes).toBeLessThan(adult.eyes);
    expect(child.eye).toBeGreaterThan(adult.eye);
    expect(child.chin).toBeGreaterThan(adult.chin);
    const skin = headGeometry(headOf(small));
    const plain = headGeometry(headOf(small), true);
    expect(skin.getAttribute("position").count).toBe(
      plain.getAttribute("position").count,
    );
    expect(skin.getAttribute("uv").count).toBe(
      skin.getAttribute("position").count,
    );
  });
});

describe("a painted face", () => {
  it("paints every mood, brow and frown, and paints again only when one changes", () => {
    const paint = paintable();
    for (const look of looks) {
      const portrait = buildPortrait(
        look,
        layoutOf(look.face),
        look.face.young,
        9,
      );
      for (const painted of paintedFaces)
        for (const [lift, frown] of [
          [0, 0],
          [-1, 1],
          [1, 0.5],
        ] as const) {
          const before = paint.calls();
          portrait.paint(painted, lift, frown);
          expect(paint.calls()).toBeGreaterThan(before);
        }
      const before = paint.calls();
      portrait.paint("worry", 1, 0.5);
      expect(paint.calls()).toBe(before);
      portrait.paint("worry", 1);
      expect(paint.calls()).toBeGreaterThan(before);
    }
  });

  it("is plain skin where there is nothing to paint on", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const portrait = buildPortrait(base, layoutOf(base.face), 0, 1);
    expect(portrait.texture.image).toBeDefined();
    portrait.paint("smile", 0);
  });

  it("is set on the head joint, looks, blinks, changes its mood and lets go of what it made", () => {
    paintable();
    for (const [index, look] of looks.entries()) {
      const joint = new Object3D();
      const face = buildFace(look, joint, 0.13, index);
      expect(joint.children).toHaveLength(1);
      const at = face.place(new Vector3(0, 0, 0));
      expect(at.y).toBeCloseTo(0.88 * 0.13);
      expect(at.z).toBeCloseTo(0.005);
      for (const painted of paintedFaces) face.show(painted);
      face.brows(0.4, 0.6);
      face.blink(0.5);
      face.blink(1);
      face.look(0.4, -0.2);
      face.dispose();
    }
  });
});

describe("the toon look", () => {
  const shader = (): WebGLProgramParametersWithUniforms =>
    ({
      fragmentShader:
        "#include <common>\nvoid main() {\n#include <dithering_fragment>\n}",
      uniforms: {},
      vertexShader:
        "#include <common>\nvoid main() {\n#include <begin_vertex>\n}",
    }) as unknown as WebGLProgramParametersWithUniforms;
  const renderer = {} as unknown as WebGLRenderer;

  it("paints light in bands with a gold rim, and a sheen on deep skin", () => {
    expect(ramp(true)).toBe(ramp(true));
    expect(ramp(false)).not.toBe(ramp(true));
    const material = toon({
      color: "#ffffff",
      rim: 0.3,
      sheen: 0.5,
      soft: true,
    });
    expect(material).toBeInstanceOf(MeshToonMaterial);
    expect(material.gradientMap).toBe(ramp(true));
    const compiled = shader();
    material.onBeforeCompile(compiled, renderer);
    expect(compiled.fragmentShader).toContain("toonRim");
    expect(compiled.fragmentShader).toContain("toonSheen");
    expect(compiled.uniforms.toonSheen?.value).toBe(0.5);
    expect(material.customProgramCacheKey()).toBe("zoriginz-toon");
    const plain = toon({ color: "#808080" });
    const again = shader();
    plain.onBeforeCompile(again, renderer);
    expect(again.uniforms.toonSheen?.value).toBe(0);
  });

  it("inks round a shape, still or skinned, one ink for each width", () => {
    expect(inkMaterial(0.01)).toBe(inkMaterial(0.01));
    expect(inkMaterial(0.01)).not.toBe(inkMaterial(0.02));
    const compiled = shader();
    inkMaterial(0.01).onBeforeCompile(compiled, renderer);
    expect(compiled.vertexShader).toContain("inkWidth");
    expect(compiled.vertexShader).not.toContain("<begin_vertex>");
    expect(inkMaterial(0.01).customProgramCacheKey()).toBe("zoriginz-ink-0.01");
    const shape = headGeometry(headOf(grown), true);
    const mesh = new Mesh(shape, toon({ color: "#ffffff" }));
    expect(inked(mesh, 0.02).parent).toBe(mesh);
    const bone = new Bone();
    const line = inkedSkin(shape, new Skeleton([bone]), 0.01);
    expect(line.frustumCulled).toBe(false);
  });
});

describe("the small pieces of a head", () => {
  it("draws a tube that never twists, closed at both ends, however it starts", () => {
    const straight = [0, 1, 2, 3].map((x) => new Vector3(x * 0.1, 0, 0));
    const tube = taperedTube(straight, {
      across: 0.5,
      radius: (t) => 0.02 * (1 - t / 2),
      sides: 5,
    });
    const rings = 4 * 5;
    expect(tube.getAttribute("position").count).toBeGreaterThan(rings);
    const upward = [0, 1, 2].map((y) => new Vector3(0, y * 0.1, 0));
    const bent = taperedTube([...upward, new Vector3(0.1, 0.25, 0)], {
      radius: () => 0.01,
      sides: 3,
      up: new Vector3(0, 1, 0),
    });
    expect(bent.getAttribute("position").count).toBeGreaterThan(12);
    expect(bent.getIndex()?.count ?? 0).toBeGreaterThan(0);
  });

  it("rolls the same numbers from the same seed, and from a seed of nothing", () => {
    const [a, b] = [noise(4), noise(4)];
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    const zero = noise(0);
    const value = zero();
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThan(1);
  });

  it("winds a wrap over the head, its edge one clean line round it, knotted on top", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    const face = buildFace(base, new Object3D(), 0.13, 2);
    const parent = new Group();
    const owned: MeshToonMaterial[] = [];
    wrap(parent, face, "#c9a0ff", owned);
    expect(owned).toHaveLength(1);
    const [shell, ...lobes] = parent.children;
    expect(lobes).toHaveLength(2);
    if (!(shell instanceof Mesh)) throw new Error("no wrap");
    const position = shell.geometry.getAttribute("position");
    const L = face.head.layout;
    let lowest = Infinity;
    for (let index = 0; index < position.count; index += 1) {
      const y = position.getY(index) / 0.13 - 0.88;
      const z = (position.getZ(index) - 0.005) / 0.13;
      if (z > 0.7) lowest = Math.min(lowest, y);
    }
    // Over the face, the wrap comes no lower than its edge above the brows.
    expect(lowest).toBeGreaterThan(L.brow);
    face.dispose();
  });
});
