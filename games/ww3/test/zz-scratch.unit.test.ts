import { test } from "vitest";
import { baseFor } from "../src/view/body/base.ts";
test("nan", () => {
  for (const species of ["human", "dog"] as const) {
    const g = baseFor(species, 1.6).geometry;
    for (const name of ["position", "normal", "blend", "occlusion", "skinWeight"]) {
      const a = g.getAttribute(name).array as ArrayLike<number>;
      let bad = 0; for (let i = 0; i < a.length; i += 1) if (!Number.isFinite(a[i] ?? 0)) bad += 1;
      console.log(species, name, bad, a.length);
    }
    for (const [i, m] of (g.morphAttributes["position"] ?? []).entries()) {
      const a = m.array as ArrayLike<number>; let bad = 0; for (let k = 0; k < a.length; k += 1) if (!Number.isFinite(a[k] ?? 0)) bad += 1;
      console.log(species, "morph", i, bad);
    }
  }
}, 60_000);
