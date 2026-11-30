// The Focus-Horizon level of detail, as numbers both compositors share. The scene is painted in five depth layers; each has a resolution (far
// layers are painted small, which is most of the saving) and a dissolve: how far it melts into a painterly wash, from 0 (crisp, the 4K focal
// zone) to 1 (a colour field in the mist). A layer's dissolve is its depth plus how far a point lies from the focal point, eased between an
// inner radius (fully crisp) and an outer one (fully dissolved). `dissolveAt` is the same formula the fragment shader runs, so the canvas
// fallback and the tests measure exactly what the GPU draws.
export type LayerName = "far" | "focal" | "front" | "mid" | "sky";

export interface LayerSpec {
  // The fraction of a fully dissolved layer's alpha that fades into the mist.
  readonly alphaFade: number;
  readonly depth: number;
  readonly name: LayerName;
  // How much distance from the focal point adds to the dissolve.
  readonly radial: number;
  // The layer's resolution as a share of the focal layer's.
  readonly scale: number;
}

export const layerSpecs: readonly LayerSpec[] = [
  { alphaFade: 0, depth: 0.5, name: "sky", radial: 0.2, scale: 0.125 },
  { alphaFade: 0.15, depth: 0.4, name: "far", radial: 0.25, scale: 0.25 },
  { alphaFade: 0.1, depth: 0.28, name: "mid", radial: 0.4, scale: 0.5 },
  { alphaFade: 0, depth: 0, name: "focal", radial: 0.85, scale: 1 },
  { alphaFade: 0.25, depth: 0.2, name: "front", radial: 0.6, scale: 1 },
];

// The crisp zone's radius and the radius where the dissolve is complete, in screen heights from the focal point.
export const focusRadius = 0.2;
export const fadeRadius = 0.78;
// The blurriest mipmap level a fully dissolved layer is read from.
export const maxLod = 6;

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export interface Uv {
  readonly x: number;
  readonly y: number;
}

// How dissolved a layer is at a point (both in 0..1 of the screen, y down), for a screen `aspect` wide per unit of height.
export function dissolveAt(
  layer: LayerSpec,
  at: Uv,
  focus: Uv,
  aspect: number,
): number {
  const dx = (at.x - focus.x) * aspect;
  const dy = at.y - focus.y;
  const reach = Math.sqrt(dx * dx + dy * dy);
  return Math.min(
    1,
    Math.max(
      0,
      layer.depth + layer.radial * smoothstep(focusRadius, fadeRadius, reach),
    ),
  );
}

const powerOfTwo = (value: number): number =>
  2 ** Math.ceil(Math.log2(Math.max(1, value)));

// The focal layer's width: the screen's device pixels, rounded up to a power of two (so every layer can have mipmaps, even on WebGL 1),
// from 512 up to 4096 (a 4K screen's focal zone at full sharpness), or 2048 on a phone, whose memory is smaller.
export function focalWidthFor(
  cssWidth: number,
  pixelRatio: number,
  phone: boolean,
): number {
  const wanted = powerOfTwo(Math.round(cssWidth * Math.max(1, pixelRatio)));
  return Math.min(phone ? 2048 : 4096, Math.max(512, wanted));
}

// Each layer's canvas: a power of two, twice as wide as it is high, at the layer's share of the focal width (never under 64 wide).
export function layerSize(
  layer: LayerSpec,
  focalWidth: number,
): { readonly height: number; readonly width: number } {
  const width = Math.max(64, Math.round(focalWidth * layer.scale));
  return { height: width / 2, width };
}

// The screen's own canvas: 16:9 at the device's pixels, no wider than the focal layer.
export function screenSize(
  cssWidth: number,
  pixelRatio: number,
  focalWidth: number,
): { readonly height: number; readonly width: number } {
  const width = Math.max(
    320,
    Math.min(focalWidth, Math.round(cssWidth * Math.max(1, pixelRatio))),
  );
  return { height: Math.round((width * 9) / 16), width };
}
