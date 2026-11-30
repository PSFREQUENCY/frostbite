// Fakes for drawing where nothing draws: a 2D context that records what is painted, a WebGL context that takes every call, and a canvas
// that hands either back. Each is a proxy, so a call the painters make that the fake does not list still lands somewhere harmless.
export interface Painted {
  readonly calls: string[];
  readonly styles: string[];
  readonly texts: string[];
}

const gradient = { addColorStop: () => undefined };

export function recording2d(): {
  readonly context: CanvasRenderingContext2D;
  readonly painted: Painted;
} {
  const painted: Painted = { calls: [], styles: [], texts: [] };
  const kept = new Map<PropertyKey, unknown>([
    ["globalAlpha", 1],
    ["lineWidth", 1],
  ]);
  const made: Record<string, (...args: never[]) => unknown> = {
    createConicGradient: () => gradient,
    createLinearGradient: () => gradient,
    createPattern: () => ({ setTransform: () => undefined }),
    createRadialGradient: () => gradient,
    getImageData: (_x: number, _y: number, width: number, height: number) => ({
      data: new Uint8ClampedArray(Math.max(1, width * height * 4)),
      height,
      width,
    }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    isPointInPath: () => false,
    measureText: (text: string) => ({ width: text.length * 7 }),
  };
  const context = new Proxy(
    {},
    {
      get(_, key) {
        if (kept.has(key)) return kept.get(key);
        if (typeof key !== "string" || key === "then") return undefined;
        const fake = made[key];
        if (fake !== undefined) return fake;
        return (...args: unknown[]) => {
          painted.calls.push(key);
          if (key === "fillText" || key === "strokeText")
            painted.texts.push(String(args[0]));
        };
      },
      set(_, key, value: unknown) {
        kept.set(key, value);
        if (key === "fillStyle" && typeof value === "string")
          painted.styles.push(value);
        return true;
      },
    },
  );
  return { context: context as unknown as CanvasRenderingContext2D, painted };
}

export interface GlOptions {
  readonly compiles?: boolean;
  readonly links?: boolean;
  readonly shaders?: boolean;
}

export function fakeGl(options: GlOptions = {}): {
  readonly calls: string[];
  readonly gl: WebGL2RenderingContext;
} {
  const calls: string[] = [];
  const constants = new Map<string, number>();
  const gl = new Proxy(
    {},
    {
      get(_, key) {
        if (typeof key !== "string" || key === "then") return undefined;
        if (/^[A-Z0-9_]+$/u.test(key)) {
          if (!constants.has(key)) constants.set(key, constants.size + 1);
          return constants.get(key);
        }
        if (key === "drawingBufferWidth") return 960;
        if (key === "drawingBufferHeight") return 540;
        if (key === "getShaderParameter") return () => options.compiles ?? true;
        if (key === "getProgramParameter") return () => options.links ?? true;
        if (key === "getExtension") return () => null;
        if (key === "createShader")
          return () => (options.shaders === false ? null : { shader: true });
        if (key.startsWith("create")) return () => ({ made: key });
        if (key === "getUniformLocation")
          return (_program: unknown, name: string) => ({ name });
        return () => void calls.push(key);
      },
    },
  );
  return { calls, gl: gl as unknown as WebGL2RenderingContext };
}

export interface FakeCanvas {
  readonly canvas: HTMLCanvasElement;
  // Fires the canvas's `webglcontextlost` listeners, as a browser does when the GPU goes.
  lose(): void;
}

export function fakeCanvas(
  contexts: Readonly<Record<string, unknown>>,
  size: { readonly clientHeight: number; readonly clientWidth: number } = {
    clientHeight: 540,
    clientWidth: 960,
  },
): FakeCanvas {
  const listeners: (() => void)[] = [];
  const canvas = {
    ...size,
    addEventListener: (type: string, listener: () => void) => {
      if (type === "webglcontextlost") listeners.push(listener);
    },
    getContext: (kind: string) => contexts[kind] ?? null,
    height: 150,
    width: 300,
  };
  return {
    canvas: canvas as unknown as HTMLCanvasElement,
    lose: () => {
      for (const listener of listeners) listener();
    },
  };
}
