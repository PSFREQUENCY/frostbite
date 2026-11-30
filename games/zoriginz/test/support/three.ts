// Three.js with the two parts that need a GPU swapped for stand-ins, for tests that build the world in Node: the renderer counts what it
// is asked to draw, and the environment generator hands back an empty texture. Everything else (geometry, materials, the scene graph,
// the maths) is the real library. Use it as `vi.mock("three", async (original) => (await import("./support/three.ts")).fakeThree(await
// original()))`.
export const drawn = { renders: 0, sizes: [] as string[], targets: 0 };

export function fakeThree<T extends { readonly Texture: new () => object }>(
  three: T,
): T & {
  readonly PMREMGenerator: unknown;
  readonly WebGLRenderer: unknown;
} {
  class WebGLRenderer {
    outputColorSpace = "";
    shadowMap = { enabled: false, type: 0 };
    toneMapping = 0;
    toneMappingExposure = 1;
    dispose(): void {
      drawn.sizes.push("disposed");
    }
    render(): void {
      drawn.renders += 1;
    }
    setPixelRatio(ratio: number): void {
      drawn.sizes.push(`@${String(ratio)}`);
    }
    setRenderTarget(target: unknown): void {
      if (target !== null) drawn.targets += 1;
    }
    setSize(width: number, height: number): void {
      drawn.sizes.push(`${String(width)}x${String(height)}`);
    }
  }
  class PMREMGenerator {
    compileEquirectangularShader(): void {
      return undefined;
    }
    dispose(): void {
      return undefined;
    }
    fromScene(): { readonly dispose: () => void; readonly texture: object } {
      return { dispose: () => undefined, texture: new three.Texture() };
    }
  }
  return { ...three, PMREMGenerator, WebGLRenderer };
}

// The WebGL 2 context the stage asks the canvas for: a class of the global's name, which names no renderer (so it is not software).
export class FakeWebGl2 {
  getExtension(name: string): object | null {
    return name === "WEBGL_lose_context"
      ? { loseContext: () => undefined }
      : null;
  }
  getParameter(): null {
    return null;
  }
}

export const glCanvas = (
  context: unknown = new FakeWebGl2(),
  clientWidth = 960,
  clientHeight = 540,
): HTMLCanvasElement =>
  ({
    clientHeight,
    clientWidth,
    getContext: () => context,
  }) as unknown as HTMLCanvasElement;
